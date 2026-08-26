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
import { takeItem } from "../../lib/ItemUtil";
import { hasLimitedMaterials } from "../../lib/EntityUtil";
class CoconutGrowthComponent {
    constructor() {
        this.onPlayerInteract = this.onPlayerInteract.bind(this);
        this.onRandomTick = this.onRandomTick.bind(this);
    }
    onPlayerInteract(args) {
        const block = args.block;
        const player = args.player;
        if (!player) return;
        const inventory = player.getComponent("inventory");
        const container = inventory?.container;
        if (!container) return;
        const itemStack = container.getItem(player.selectedSlotIndex);
        if (itemStack?.typeId !== "minecraft:bone_meal") return;
        const typeId = block.typeId;
        if (typeId === "braziliandelight:green_cocount" || typeId === "braziliandelight:green_coconut") {
            const direction = block.permutation.getState('minecraft:cardinal_direction');
            const under = Number(block.permutation.getState("braziliandelight:under") ?? 1);
            this.spawnGrowEffects(block, player);
            const coconutPerm = BlockPermutation.resolve("braziliandelight:coconut", {
                "minecraft:cardinal_direction": direction,
                "braziliandelight:under": under,
                "braziliandelight:falling": false
            });
            block.setPermutation(coconutPerm);
            if (hasLimitedMaterials(player)) {
                takeItem(container, player.selectedSlotIndex, 1);
            }
            return;
        }
        if (typeId === "braziliandelight:coconut" || typeId === "braziliandelight:cocount" || typeId === "braziliandelight:golden_coconut") {
            const isUnder = Number(block.permutation.getState("braziliandelight:under") ?? 0) === 1;
            const isFalling = Boolean(block.permutation.getState("braziliandelight:falling"));
            if (!isUnder || isFalling) return;
            this.spawnGrowEffects(block, player);
            const newPerm = block.permutation.withState("braziliandelight:falling", true);
            block.setPermutation(newPerm);
            if (hasLimitedMaterials(player)) {
                takeItem(container, player.selectedSlotIndex, 1);
            }
        }
    }
    onRandomTick(args) {
        const block = args.block;
        const typeId = block.typeId;
        if (typeId === "braziliandelight:green_cocount" || typeId === "braziliandelight:green_coconut") {
            if (Math.random() < 0.50) {
                const direction = block.permutation.getState('minecraft:cardinal_direction');
                const under = Number(block.permutation.getState("braziliandelight:under") ?? 1);
                const coconutPerm = BlockPermutation.resolve("braziliandelight:coconut", {
                    "minecraft:cardinal_direction": direction,
                    "braziliandelight:under": under,
                    "braziliandelight:falling": false
                });
                block.setPermutation(coconutPerm);
            }
            return;
        }
        if (typeId === "braziliandelight:coconut" || typeId === "braziliandelight:cocount" || typeId === "braziliandelight:golden_coconut") {
            const isUnder = Number(block.permutation.getState("braziliandelight:under") ?? 0) === 1;
            const isFalling = Boolean(block.permutation.getState("braziliandelight:falling"));
            if (isUnder && !isFalling && Math.random() < 0.15) {
                const newPerm = block.permutation.withState("braziliandelight:falling", true);
                block.setPermutation(newPerm);
            }
        }
    }
    spawnGrowEffects(block, player) {
        block.dimension.spawnParticle("minecraft:crop_growth_emitter", {
            x: block.location.x + 0.4,
            y: block.location.y + 0.4,
            z: block.location.z + 0.4
        });
        player.playSound("item.bone_meal.use", block.location);
    }
}
export class CoconutGrowthRegister {
    register(args) {
        args.blockComponentRegistry.registerCustomComponent('braziliandelight:cocount_growth', new CoconutGrowthComponent());
    }
}
__decorate([
    EventAPI.register(system.beforeEvents.startup),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [StartupEvent]),
    __metadata("design:returntype", void 0)
], CoconutGrowthRegister.prototype, "register", null);