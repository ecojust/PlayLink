// Quality presets (§5.2). pixelRatio is a cap on the device pixel ratio; pointLights is the size
// of the PointLight pool fed by setLightSources; scatter scales the ground-detail instance count.
export const DEFAULT_QUALITY = 'medium'; // the preset the page starts at

export const QUALITY = {
  low: {
    pixelRatio: 1,
    shadows: false,
    shadowMapSize: 1024,
    shadowRadius: 1,
    bloom: false,
    outlines: false,
    fxaa: true,
    msaa: 0,
    pointLights: 2,
    pointShadow: false,
    scatter: 0.55,
  },
  medium: {
    pixelRatio: 1.5,
    shadows: true,
    shadowMapSize: 2048,
    shadowRadius: 2.5,
    bloom: true,
    outlines: true,
    fxaa: true,
    msaa: 0,
    pointLights: 6,
    pointShadow: false,
    scatter: 1,
  },
  high: {
    pixelRatio: 2,
    shadows: true,
    shadowMapSize: 4096,
    shadowRadius: 4,
    bloom: true,
    outlines: true,
    fxaa: false,
    msaa: 4,
    pointLights: 8,
    pointShadow: true,
    scatter: 1,
  },
};

export const pixelRatioFor = (preset) => Math.min(window.devicePixelRatio, preset.pixelRatio);
