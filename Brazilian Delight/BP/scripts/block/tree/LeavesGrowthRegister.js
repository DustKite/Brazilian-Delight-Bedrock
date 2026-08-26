var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};

import { BlockPermutation, StartupEvent, system } from "@minecraft/server";
import { EventAPI } from "../../lib/EventAPI";
import { hasLimitedMaterials } from "../../lib/EntityUtil";
import { takeItem } from "../../lib/ItemUtil";

class LeavesGrowthComponent {
    constructor() {
        this.onRandomTick = this.onRandomTick.bind(this);
        this.onPlayerInteract = this.onPlayerInteract.bind(this);
    }

    onRandomTick(args) {
        const { block } = args;
        const growth = Number(block.permutation.getState("farmersdelight:growth") ?? 0);

        if (block.typeId === "braziliandelight:lemon_leaves") {
            if (growth >= 1 && growth < 4 && Math.random() < 0.20) {
                block.setPermutation(block.permutation.withState("farmersdelight:growth", growth + 1));
            }
            return;
        }

        if (block.typeId === "braziliandelight:coconut_palm_leaves" && growth === 1) {
            const blockBelow = block.below();
            if (blockBelow && (blockBelow.isAir || blockBelow.typeId === "minecraft:air")) {
                const roll = Math.random();
                if (roll < 0.02) {
                    blockBelow.setPermutation(
                        BlockPermutation.resolve("braziliandelight:golden_coconut", { "braziliandelight:under": 1 })
                    );
                } else if (roll < 0.15) {
                    blockBelow.setPermutation(
                        BlockPermutation.resolve("braziliandelight:green_coconut", { "braziliandelight:under": 1 })
                    );
                }
            }
        }
    }

    onPlayerInteract(args) {
        const { block, player } = args;
        if (!player) return;

        const inventory = player.getComponent("inventory");
        const container = inventory?.container;
        const itemStack = container?.getItem(player.selectedSlotIndex);
        const growth = Number(block.permutation.getState("farmersdelight:growth") ?? 0);
        const particleLoc = { x: block.location.x + 0.5, y: block.location.y + 0.5, z: block.location.z + 0.5 };

        if (block.typeId === "braziliandelight:lemon_leaves") {
            if (growth === 0) return;

            if (growth >= 4) {
                const { x, y, z } = block.location;
                block.dimension.runCommand(`loot spawn ${x} ${y} ${z} loot "braziliandelight/leaves/lemon/lemon_leaves_riped"`);
                player.playSound("block.sweet_berry_bush.pick", block.location);
                block.setPermutation(block.permutation.withState("farmersdelight:growth", 1));
                return;
            }

            if (growth < 4 && itemStack?.typeId === "minecraft:bone_meal") {
                block.dimension.spawnParticle("minecraft:crop_growth_emitter", particleLoc);
                player.playSound("item.bone_meal.use", block.location);
                block.setPermutation(block.permutation.withState("farmersdelight:growth", growth + 1));
                if (hasLimitedMaterials(player)) takeItem(container, player.selectedSlotIndex, 1);
            }
            return;
        }

        if (block.typeId === "braziliandelight:coconut_palm_leaves") {
            if (growth === 1 && itemStack?.typeId === "minecraft:bone_meal") {
                const blockBelow = block.below();
                if (blockBelow && (blockBelow.isAir || blockBelow.typeId === "minecraft:air")) {
                    block.dimension.spawnParticle("minecraft:crop_growth_emitter", particleLoc);
                    player.playSound("item.bone_meal.use", block.location);
                    const isGolden = Math.random() < 0.02;
                    const coconutType = isGolden ? "braziliandelight:golden_coconut" : "braziliandelight:green_coconut";
                    blockBelow.setPermutation(
                        BlockPermutation.resolve(coconutType, { "braziliandelight:under": 1 })
                    );
                    if (hasLimitedMaterials(player)) takeItem(container, player.selectedSlotIndex, 1);
                }
            }
        }
    }
}

export class LeavesGrowthRegister {
    register(args) {
        args.blockComponentRegistry.registerCustomComponent("braziliandelight:leaves_growth", new LeavesGrowthComponent());
    }
}

__decorate([
    EventAPI.register(system.beforeEvents.startup),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [StartupEvent]),
    __metadata("design:returntype", void 0)
], LeavesGrowthRegister.prototype, "register", null);