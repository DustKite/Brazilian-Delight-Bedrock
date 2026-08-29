var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { StartupEvent, system, EquipmentSlot } from "@minecraft/server";
import { EventAPI } from "../../lib/EventAPI";

const FLOWER_BLOCK_IDS = new Set([
    "minecraft:poppy", "minecraft:blue_orchid", "minecraft:allium",
    "minecraft:azure_bluet", "minecraft:red_tulip", "minecraft:orange_tulip",
    "minecraft:white_tulip", "minecraft:pink_tulip", "minecraft:oxeye_daisy",
    "minecraft:cornflower", "minecraft:lily_of_the_valley", "minecraft:dandelion",
    "minecraft:wither_rose", "minecraft:sunflower", "minecraft:lilac",
    "minecraft:rose_bush", "minecraft:peony", "minecraft:flowering_azalea",
    "minecraft:azalea_leaves_flowered", "minecraft:mangrove_propagule",
    "minecraft:pitcher_plant", "minecraft:torchflower", "minecraft:cherry_leaves",
    "minecraft:pink_petals", "minecraft:wildflowers", "minecraft:cactus_flower",
    "minecraft:closed_eyeblossom", "minecraft:open_eyeblossom"
]);

function hasNearbyFlower(dimension, pos) {
    for (let dx = -2; dx <= 2; dx++) {
        for (let dy = -2; dy <= 2; dy++) {
            for (let dz = -2; dz <= 2; dz++) {
                const targetBlock = dimension.getBlock({ x: pos.x + dx, y: pos.y + dy, z: pos.z + dz });
                if (!targetBlock) continue;
                if (
                    FLOWER_BLOCK_IDS.has(targetBlock.typeId) ||
                    targetBlock.hasTag("flower") ||
                    targetBlock.hasTag("minecraft:flower") ||
                    targetBlock.hasTag("flowers") ||
                    targetBlock.hasTag("minecraft:flowers")
                ) {
                    return true;
                }
            }
        }
    }
    return false;
}

function getOffset(pos, offset) {
    const ox = Array.isArray(offset) ? (offset[0] || 0) : 0;
    const oy = Array.isArray(offset) ? (offset[1] || 0) : 0;
    const oz = Array.isArray(offset) ? (offset[2] || 0) : 0;
    return {
        x: Math.floor(pos.x + ox),
        y: Math.floor(pos.y + oy),
        z: Math.floor(pos.z + oz)
    };
}

function getGrowthStage(block) {
    try { return block.permutation.getState("farmersdelight:growth") ?? 0; } catch { return 0; }
}

function setGrowthStage(block, stage) {
    try {
        const p = block.permutation;
        if (p.getState("farmersdelight:growth") !== undefined) block.setPermutation(p.withState("farmersdelight:growth", stage));
    } catch { }
}

function getWeightedIndex(weights, length) {
    if (!Array.isArray(weights) || weights.length === 0) {
        return Math.floor(Math.random() * length);
    }
    let totalWeight = 0;
    for (let i = 0; i < length; i++) {
        totalWeight += (typeof weights[i] === "number" && weights[i] > 0) ? weights[i] : 1;
    }
    let randomVal = Math.random() * totalWeight;
    for (let i = 0; i < length; i++) {
        const w = (typeof weights[i] === "number" && weights[i] > 0) ? weights[i] : 1;
        if (randomVal < w) {
            return i;
        }
        randomVal -= w;
    }
    return 0;
}

function generateTree(block, dimension, sapling) {
    const locPos = { x: Math.floor(block.location.x), y: Math.floor(block.location.y), z: Math.floor(block.location.z) };
    const originalPermutation = block.permutation;
    block.dimension.setBlockType(block.location, "minecraft:air");
    let success = false;

    const isBeehiveSupported = Boolean(sapling?.beehive || (sapling?.beehive_structures && sapling.beehive_structures.length > 0));
    let shouldGenerateBeehive = false;

    if (isBeehiveSupported) {
        const flowerFound = hasNearbyFlower(dimension, locPos);
        const beehiveChance = typeof sapling?.beehive_chance === "number" ? sapling.beehive_chance : 0.05;
        shouldGenerateBeehive = flowerFound && Math.random() < beehiveChance;
    }

    const structures = shouldGenerateBeehive && sapling?.beehive_structures && sapling.beehive_structures.length > 0
        ? sapling.beehive_structures
        : sapling?.structures;

    const weights = shouldGenerateBeehive && sapling?.beehive_structure_weights
        ? sapling.beehive_structure_weights
        : sapling?.structure_weights;

    const offsets = shouldGenerateBeehive && sapling?.beehive_structure_offsets
        ? sapling.beehive_structure_offsets
        : sapling?.structure_offsets;

    if (structures && structures.length > 0) {
        const index = getWeightedIndex(weights, structures.length);
        const feature = structures[index];
        const offset = offsets?.[index] ?? sapling?.global_structure_offset;
        const targetLoc = getOffset(locPos, offset);
        try {
            success = dimension.placeFeature(feature, targetLoc);
        } catch (e) {
            success = false;
        }
    } else {
        const featureName = shouldGenerateBeehive
            ? `braziliandelight:${sapling?.name}_tree_with_beehive_feature`
            : `braziliandelight:${sapling?.name}_tree_feature`;
        try {
            success = dimension.placeFeature(featureName, locPos);
        } catch {
            if (shouldGenerateBeehive) {
                try {
                    success = dimension.placeFeature(`braziliandelight:${sapling?.name}_tree_feature`, locPos);
                } catch {
                    success = false;
                }
            } else {
                success = false;
            }
        }
    }
    if (!success) {
        block.setPermutation(originalPermutation);
    }
}

class SaplingComponent {
    constructor() {
        this.onPlayerInteract = this.onPlayerInteract.bind(this);
        this.onRandomTick = this.onRandomTick.bind(this);
    }
    onPlayerInteract(args, param) {
        const { player, block, dimension } = args;
        const equip = player.getComponent("minecraft:equippable");
        if (!equip) return;
        let item = equip.getEquipment(EquipmentSlot.Mainhand);
        if (!item || item.typeId !== "minecraft:bone_meal") return;
        const isCreative = player.getGameMode() === "Creative";
        const centerPos = typeof block.center === "function" ? block.center() : { x: block.location.x + 0.5, y: block.location.y + 0.5, z: block.location.z + 0.5 };
        dimension.spawnParticle("minecraft:crop_growth_emitter", centerPos);
        dimension.playSound("item.bone_meal.use", centerPos);
        if (!isCreative) {
            item.amount <= 1 ? item = undefined : item.amount--;
            equip.setEquipment(EquipmentSlot.Mainhand, item);
        }
        if (!isCreative && Math.random() < 0.45) return;
        const stage = getGrowthStage(block);
        if (stage === 0 && !isCreative) {
            setGrowthStage(block, 1);
            return;
        }
        generateTree(block, dimension, param?.params);
    }
    onRandomTick(args, param) {
        const { block, dimension } = args;
        if (block.getLightLevel() < 9 || Math.random() < 0.10) return;
        const stage = getGrowthStage(block);
        if (stage === 0) {
            if (Math.random() < 0.45) setGrowthStage(block, 1);
            return;
        }
        generateTree(block, dimension, param?.params);
    }
}

export class SaplingRegister {
    register(args) {
        args.blockComponentRegistry.registerCustomComponent("braziliandelight:sapling", new SaplingComponent());
    }
}
__decorate([
    EventAPI.register(system.beforeEvents.startup),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [StartupEvent]),
    __metadata("design:returntype", void 0)
], SaplingRegister.prototype, "register", null);