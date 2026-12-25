export const ASSETS = Object.freeze({
  'forest-far@1': { id: 'forest-far', version: 1, type: 'background', color: '#233c50' },
  'forest-mid@1': { id: 'forest-mid', version: 1, type: 'background', color: '#395b62' },
  'forest-near@1': { id: 'forest-near', version: 1, type: 'foreground', color: '#193938' },
  'yung-rig@1': { id: 'yung-rig', version: 1, type: 'character-rig' },
  'yung-rig@2': { id: 'yung-rig', version: 2, type: 'character-rig', parts: ['yung-head-front@1', 'yung-torso-front@1', 'yung-upper-arm@1', 'yung-forearm@1', 'yung-hand-open@1'] },
  'yung-rig@3': { id: 'yung-rig', version: 3, type: 'character-rig', parts: ['yung-head-front@1', 'yung-torso-front@1', 'yung-upper-arm@1', 'yung-forearm@1', 'yung-hand-open@1', 'yung-thigh@1', 'yung-shin@1', 'yung-boot@1'] },
  'yung-rig@4': { id: 'yung-rig', version: 4, type: 'character-rig', parts: ['yung-head-front@1', 'yung-torso-front@1', 'yung-upper-arm@1', 'yung-forearm@1', 'yung-hand-open@1', 'yung-hand-grip@1', 'yung-thigh@1', 'yung-shin@1', 'yung-boot@1'] },
  'yung-rig@5': { id: 'yung-rig', version: 5, type: 'character-rig', parts: ['yung-head-front@1', 'yung-torso-front@1', 'yung-upper-arm@1', 'yung-forearm@1', 'yung-hand-open@1', 'yung-hand-grip@2', 'yung-thigh@1', 'yung-shin@1', 'yung-boot@1'] },
  'yung-rig@6': { id: 'yung-rig', version: 6, type: 'character-rig', parts: ['yung-head-front@1', 'yung-torso-front@2', 'yung-upper-arm@1', 'yung-forearm@1', 'yung-hand-open@1', 'yung-hand-grip@2', 'yung-thigh@1', 'yung-shin@1', 'yung-boot@1'] },
  'yung-rig@7': { id: 'yung-rig', version: 7, type: 'character-rig', parts: ['yung-head-front@1', 'yung-torso-front@2', 'yung-sleeve@1', 'yung-hand-open@1', 'yung-hand-grip@2', 'yung-thigh@1', 'yung-shin@1', 'yung-boot@1'], meshSegments: ['upperArm', 'forearm'] },
  'yung-rig@8': { id: 'yung-rig', version: 8, type: 'character-rig', parts: ['yung-head-front@1', 'yung-torso-front@1', 'yung-hand-open@1', 'yung-hand-grip@2', 'yung-thigh@1', 'yung-shin@1', 'yung-boot@1'], meshSegments: ['upperArm', 'forearm'] },
  'yung-rig@9': { id: 'yung-rig', version: 9, type: 'character-rig', parts: ['yung-head-front@1', 'yung-torso-front@1', 'yung-hand-open@1', 'yung-hand-grip@2', 'yung-thigh@1', 'yung-shin@1', 'yung-boot@1'], meshSegments: ['upperArm', 'forearm'], proportions: { upperArm: 0.44, forearm: 0.44, shoulderX: 0.48, shoulderY: 0.42 }, wristBridge: true },
  'yung-rig@10': { id: 'yung-rig', version: 10, type: 'character-rig', parts: ['yung-head-front@1', 'yung-torso-front@1', 'yung-hand-open@1', 'yung-hand-grip@2', 'yung-thigh@1', 'yung-shin@1', 'yung-boot@1'], meshSegments: ['upperArm', 'forearm'], proportions: { upperArm: 0.44, forearm: 0.44, shoulderX: 0.48, shoulderY: 0.42 }, wristBridge: true, handPoses: ['open', 'rub', 'grip'] },
  'yung-rig@11': { id: 'yung-rig', version: 11, type: 'character-rig', parts: ['yung-head-front@1', 'yung-torso-front@1', 'yung-hand-open@1', 'yung-hand-rub@1', 'yung-hand-grip@2', 'yung-thigh@1', 'yung-shin@1', 'yung-boot@1'], meshSegments: ['upperArm', 'forearm'], proportions: { upperArm: 0.44, forearm: 0.44, shoulderX: 0.48, shoulderY: 0.42 }, wristBridge: true, handPoses: ['open', 'rub', 'grip'] },
  'yung-rig@12': { id: 'yung-rig', version: 12, type: 'character-rig', parts: ['yung-head-front@1', 'yung-torso-front@1', 'yung-hand-open@1', 'yung-hand-rub@1', 'yung-hand-grip@2', 'yung-torch-hand@1', 'yung-gas-torch@1', 'yung-thigh@1', 'yung-shin@1', 'yung-boot@1'], meshSegments: ['upperArm', 'forearm'], handPoses: ['open', 'rub', 'grip', 'torch'] },
  'yung-head-front@1': { id: 'yung-head-front', version: 1, type: 'character-part', src: '/assets/characters/yung-head-front-v1.png' },
  'yung-torso-front@1': { id: 'yung-torso-front', version: 1, type: 'character-part', src: '/assets/characters/yung-torso-front-v1.png' },
  'yung-torso-front@2': { id: 'yung-torso-front', version: 2, type: 'character-part', src: '/assets/characters/yung-torso-front-v2.png' },
  'yung-upper-arm@1': { id: 'yung-upper-arm', version: 1, type: 'character-part', src: '/assets/characters/yung-right-upper-arm-v1.png' },
  'yung-forearm@1': { id: 'yung-forearm', version: 1, type: 'character-part', src: '/assets/characters/yung-right-forearm-v1.png' },
  'yung-sleeve@1': { id: 'yung-sleeve', version: 1, type: 'character-part', src: '/assets/characters/yung-right-sleeve-v1.png' },
  'yung-hand-open@1': { id: 'yung-hand-open', version: 1, type: 'character-part', src: '/assets/characters/yung-right-hand-open-v1.png' },
  'yung-hand-rub@1': { id: 'yung-hand-rub', version: 1, type: 'character-part', src: '/assets/characters/yung-hand-rub-v1.png' },
  'yung-torch-hand@1': { id: 'yung-torch-hand', version: 1, type: 'character-part', src: '/assets/characters/yung-torch-hand-v1.png' },
  'yung-gas-torch@1': { id: 'yung-gas-torch', version: 1, type: 'prop', src: '/assets/characters/yung-gas-torch-v1.png' },
  'yung-thigh@1': { id: 'yung-thigh', version: 1, type: 'character-part', src: '/assets/characters/yung-right-thigh-v1.png' },
  'yung-shin@1': { id: 'yung-shin', version: 1, type: 'character-part', src: '/assets/characters/yung-right-shin-v1.png' },
  'yung-boot@1': { id: 'yung-boot', version: 1, type: 'character-part', src: '/assets/characters/yung-right-boot-v1.png' },
  'yung-hand-grip@1': { id: 'yung-hand-grip', version: 1, type: 'character-part', src: '/assets/characters/yung-hand-grip-v1.png' },
  'yung-hand-grip@2': { id: 'yung-hand-grip', version: 2, type: 'character-part', src: '/assets/characters/yung-hand-grip-v2.png' },
  'wood@1': { id: 'wood', version: 1, type: 'prop' },
  'lighter@1': { id: 'lighter', version: 1, type: 'prop' },
  'torch@1': { id: 'torch', version: 1, type: 'prop' },
  'smoke@1': { id: 'smoke', version: 1, type: 'effect' },
  'fire@1': { id: 'fire', version: 1, type: 'effect' },
});

export function resolveAsset(id, version) {
  const asset = ASSETS[`${id}@${version}`];
  if (!asset) throw new Error(`Unknown asset version: ${id}@${version}`);
  return asset;
}
