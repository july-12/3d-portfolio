import * as THREE from 'three';
import type { LightingMode, RgbGiMixState } from '../types';

export interface SharedRgbGiUniforms {
  uWindowColor: { value: THREE.Color };
  uWindowIntensity: { value: number };
  uLampColor: { value: THREE.Color };
  uLampIntensity: { value: number };
  uStripColor: { value: THREE.Color };
  uStripIntensity: { value: number };
  uAmbientFloor: { value: THREE.Color };
  uDebugMode: { value: number };
}

export const RGB_GI_PRESETS: Record<LightingMode, Omit<RgbGiMixState, 'debugMode'>> = {
  sunset: {
    windowIntensity: 1.65,
    windowColor: '#FFA666',
    lampIntensity: 1.6,
    lampColor: '#FFC46B',
    stripIntensity: 1.5,
    stripColor: '#FFA94D',
  },
  night: {
    windowIntensity: 0.75,
    windowColor: '#6EA4FF',
    lampIntensity: 1.9,
    lampColor: '#FFC266',
    stripIntensity: 1.85,
    stripColor: '#38BDF8',
  },
  day: {
    windowIntensity: 2.15,
    windowColor: '#FFFDF9',
    lampIntensity: 0.55,
    lampColor: '#FFD08A',
    stripIntensity: 0.65,
    stripColor: '#FDBA74',
  },
};

export function createSharedRgbGiUniforms(): SharedRgbGiUniforms {
  const init = RGB_GI_PRESETS.sunset;
  return {
    uWindowColor: { value: new THREE.Color(init.windowColor) },
    uWindowIntensity: { value: init.windowIntensity },
    uLampColor: { value: new THREE.Color(init.lampColor) },
    uLampIntensity: { value: init.lampIntensity },
    uStripColor: { value: new THREE.Color(init.stripColor) },
    uStripIntensity: { value: init.stripIntensity },
    uAmbientFloor: { value: new THREE.Color('#383E4E') },
    uDebugMode: { value: 0 },
  };
}

/**
 * Injects Bruno Simon-style 3-Channel RGB Cycles Global Illumination mixing + Debug Inspector
 * into Three.js r170 MeshStandardMaterial with lifted midtone GI transfer curve and airy room bounce.
 */
export function enhanceMaterialWithRgbCyclesGi(
  baseMat: THREE.MeshStandardMaterial,
  giMap: THREE.Texture,
  aoMap: THREE.Texture,
  sharedUniforms: SharedRgbGiUniforms,
  aoIntensity = 0.55
): THREE.MeshStandardMaterial {
  const mat = baseMat.clone();
  mat.lightMap = giMap;
  mat.lightMapIntensity = 1.0;
  mat.aoMap = aoMap;
  mat.aoMapIntensity = aoIntensity;

  mat.customProgramCacheKey = () => 'bruno-rgb-cycles-gi-v2-bright';

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindowColor = sharedUniforms.uWindowColor;
    shader.uniforms.uWindowIntensity = sharedUniforms.uWindowIntensity;
    shader.uniforms.uLampColor = sharedUniforms.uLampColor;
    shader.uniforms.uLampIntensity = sharedUniforms.uLampIntensity;
    shader.uniforms.uStripColor = sharedUniforms.uStripColor;
    shader.uniforms.uStripIntensity = sharedUniforms.uStripIntensity;
    shader.uniforms.uAmbientFloor = sharedUniforms.uAmbientFloor;
    shader.uniforms.uDebugMode = sharedUniforms.uDebugMode;

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <common>',
      /* glsl */ `
      #include <common>
      uniform vec3 uWindowColor;
      uniform float uWindowIntensity;
      uniform vec3 uLampColor;
      uniform float uLampIntensity;
      uniform vec3 uStripColor;
      uniform float uStripIntensity;
      uniform vec3 uAmbientFloor;
      uniform int uDebugMode;
      `
    );

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_maps>',
      /* glsl */ `
      #if defined( RE_IndirectDiffuse )
        #ifdef USE_LIGHTMAP
          vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
          // Lifted midtone GI curve (gamma 1.32) for bright, airy room indirect bounce + soft highlight roll-off
          vec3 giLinear = pow( max( lightMapTexel.rgb, vec3( 0.0 ) ), vec3( 1.32 ) ) * 3.35;
          vec3 mixedGi = giLinear.r * uWindowColor * uWindowIntensity
                       + giLinear.g * uLampColor   * uLampIntensity
                       + giLinear.b * uStripColor  * uStripIntensity
                       + uAmbientFloor;
          irradiance += mixedGi * PI;
        #endif
        #if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
          iblIrradiance += getIBLIrradiance( geometryNormal ) * 0.52;
        #endif
      #endif
      #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
        #ifdef USE_ANISOTROPY
          radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
        #else
          radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
        #endif
        #ifdef USE_CLEARCOAT
          clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
        #endif
      #endif
      `
    );

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      /* glsl */ `
      #include <dithering_fragment>
      #ifdef USE_LIGHTMAP
        if ( uDebugMode > 0 ) {
          vec3 rawLm = texture2D( lightMap, vLightMapUv ).rgb;
          if ( uDebugMode == 1 ) {
            gl_FragColor = vec4( rawLm, 1.0 );
          } else if ( uDebugMode == 2 ) {
            gl_FragColor = vec4( vec3( rawLm.r ) * vec3( 1.0, 0.55, 0.28 ), 1.0 );
          } else if ( uDebugMode == 3 ) {
            gl_FragColor = vec4( vec3( rawLm.g ) * vec3( 0.32, 1.0, 0.50 ), 1.0 );
          } else if ( uDebugMode == 4 ) {
            gl_FragColor = vec4( vec3( rawLm.b ) * vec3( 0.28, 0.78, 1.0 ), 1.0 );
          } else if ( uDebugMode == 5 ) {
            #ifdef USE_AOMAP
              float rawAo = texture2D( aoMap, vAoMapUv ).r;
              gl_FragColor = vec4( vec3( rawAo ), 1.0 );
            #endif
          }
        }
      #endif
      `
    );
  };

  return mat;
}
