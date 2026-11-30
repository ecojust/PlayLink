// PackedMesh: an InstancedMesh that draws a changing set of parts. The drawn parts sit packed at the
// front of the instance buffers, so count is exactly the number drawn and a part can come and go at
// any time. A part is { mesh, slot }: slot is -1 while the part is not drawn, and hiding a part moves
// the last drawn one into its slot, so only the mesh ever writes a slot. Every write names its range,
// so only the slots that changed are re-uploaded.
import * as THREE from 'three';

export class PackedMesh extends THREE.InstancedMesh {
  // tinted: each part carries its own colour (instanceColor), which moves with it.
  constructor(geometry, material, capacity, { tinted = false } = {}) {
    super(geometry, material, capacity);
    this.count = 0;
    this.drawn = []; // parts by slot
    this.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (tinted) this.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
  }

  // Draws the part at matrix; a part not drawn yet goes at the end with its colour ([r, g, b]).
  show(part, matrix, color) {
    if (part.slot < 0) {
      part.slot = this.drawn.push(part) - 1;
      this.count = this.drawn.length;
      if (this.instanceColor) {
        this.instanceColor.setXYZ(part.slot, color[0], color[1], color[2]);
        touch(this.instanceColor, part.slot);
      }
    }
    this.place(part, matrix);
  }

  // Moves a drawn part; a part that is not drawn stays hidden.
  place(part, matrix) {
    if (part.slot < 0) return;
    this.setMatrixAt(part.slot, matrix);
    touch(this.instanceMatrix, part.slot);
  }

  hide(part) {
    if (part.slot < 0) return;
    const last = this.drawn.pop();
    this.count = this.drawn.length;
    if (last !== part) {
      this.drawn[part.slot] = last;
      move(this.instanceMatrix, this.count, part.slot);
      if (this.instanceColor) move(this.instanceColor, this.count, part.slot);
      last.slot = part.slot;
    }
    part.slot = -1;
  }
}

function touch(attribute, slot) {
  attribute.addUpdateRange(slot * attribute.itemSize, attribute.itemSize);
  attribute.needsUpdate = true;
}

function move(attribute, from, to) {
  const size = attribute.itemSize;
  attribute.array.copyWithin(to * size, from * size, (from + 1) * size);
  touch(attribute, to);
}
