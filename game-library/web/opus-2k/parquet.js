// Varnished timber and a low-resolution planar reflection of the players and baskets.
import * as T from './vendor/three.module.min.js';
import {floorTexture, woodWidth, woodDepth} from './court-art.js';

export function createParquet(scene, renderer, timber) {
  const markings=floorTexture(), projector=new T.Matrix4();
  timber.colorSpace=T.SRGBColorSpace;
  timber.wrapS=timber.wrapT=T.RepeatWrapping;
  timber.repeat.set(woodWidth/2.25,woodDepth/2.25);
  timber.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  markings.anisotropy=timber.anisotropy;
  const target=new T.WebGLRenderTarget(448,252,{depthBuffer:true});
  const material=new T.MeshPhongMaterial({map:timber,shininess:67,specular:0x433a32});
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{
      courtInk:{value:markings}, floorReflection:{value:target.texture}, reflectorProjection:{value:projector}
    });
    shader.vertexShader='uniform mat4 reflectorProjection; varying vec4 reflectionPoint; varying vec2 floorUV;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      floorUV=uv; reflectionPoint=reflectorProjection*modelMatrix*vec4(transformed,1.0);`);
    shader.fragmentShader='uniform sampler2D courtInk; uniform sampler2D floorReflection; varying vec4 reflectionPoint; varying vec2 floorUV;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      vec4 ink=texture2D(courtInk,floorUV);
      diffuseColor.rgb=mix(diffuseColor.rgb*vec3(1.44,1.19,1.03),ink.rgb,ink.a);`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec2 mirrorUv=reflectionPoint.xy/reflectionPoint.w*.5+.5;
      vec4 reflected=texture2D(floorReflection,mirrorUv)*.50+
        texture2D(floorReflection,mirrorUv+vec2(.0017,.003))*.25+
        texture2D(floorReflection,mirrorUv-vec2(.0017,.003))*.25;
      float varnish=.19+.19*pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.);
      outgoingLight=mix(outgoingLight,reflected.rgb,varnish*reflected.a);
      #include <opaque_fragment>`);
  };
  const floor=new T.Mesh(new T.PlaneGeometry(woodWidth,woodDepth),material);
  floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; scene.add(floor);
  const mirror=new T.PerspectiveCamera(), forward=new T.Vector3(), up=new T.Vector3();
  mirror.layers.set(2);
  const savedColor=new T.Color();
  function reflect(camera) {
    camera.updateMatrixWorld();
    const p=camera.position;
    forward.set(0,0,-1).applyQuaternion(camera.quaternion).add(p); forward.y*=-1;
    up.set(0,1,0).applyQuaternion(camera.quaternion); up.y*=-1;
    mirror.position.set(p.x,-p.y,p.z); mirror.up.copy(up); mirror.lookAt(forward);
    mirror.projectionMatrix.copy(camera.projectionMatrix); mirror.updateMatrixWorld();
    projector.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    const background=scene.background, previous=renderer.getRenderTarget(), alpha=renderer.getClearAlpha();
    renderer.getClearColor(savedColor); scene.background=null;
    const shadowUpdate=renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate=false;
    renderer.setRenderTarget(target); renderer.setClearColor(0,0);
    renderer.render(scene,mirror);
    renderer.setRenderTarget(previous); renderer.setClearColor(savedColor,alpha);
    renderer.shadowMap.autoUpdate=shadowUpdate; scene.background=background;
  }
  return {reflect, dispose(){markings.dispose();target.dispose();}};
}
