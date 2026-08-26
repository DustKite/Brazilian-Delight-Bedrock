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
    if (sapling?.structures && sapling.structures.length > 0) {
        const index = getWeightedIndex(sapling.structure_weights, sapling.structures.length);
        const feature = sapling.structures[index];
        const offset = sapling.structure_offsets?.[index] ?? sapling.global_structure_offset;
        const targetLoc = getOffset(locPos, offset);
        try {
            success = dimension.placeFeature(feature, targetLoc);
        } catch (e) {
            success = false;
        }
    } else {
        try {
            success = dimension.placeFeature(`braziliandelight:${sapling?.name}_tree_feature`, locPos);
        } catch {
            success = false;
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