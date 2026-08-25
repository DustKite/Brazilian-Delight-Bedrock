var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};

import { StartupEvent, system, PlayerBreakBlockBeforeEvent, world, ItemComponentTypes, GameMode, ItemStack } from "@minecraft/server";
import { ItemAPI } from "../lib/ItemAPI";
import { EventAPI } from "../lib/EventAPI";
class TrayComponent {
    constructor() {
        this.onPlayerInteract = this.onPlayerInteract.bind(this);
    }
    onPlayerInteract(args) {
        const { block, player } = args;
        const blockId = block.typeId;
        const itemId = blockId.endsWith("_tray") ? blockId.replace("_tray", "") : blockId;
        const state = block.permutation.getState('farmersdelight:food_block_stage');

        if (state < 6) {
            ItemAPI.spawn(block, itemId, 1);
            player.playSound("use.cloth", block.location);
            block.setPermutation(block.permutation.withState('farmersdelight:food_block_stage', state + 1));
        } else if (state == 6) {
            ItemAPI.spawn(block, "minecraft:bowl", 1);
            block.dimension.setBlockType(block.location, "minecraft:air");
            player.playSound("use.cloth", block.location);
        }
    }
}
export class TrayRegister {
    playerBreak(args) {
        const { block, itemStack, player } = args;
        if (!block.typeId.includes("_tray")) return;
        const state = block.permutation.getState('farmersdelight:food_block_stage');
        if (state === undefined || state === 0) return;
        args.cancel = true;
        const dimension = block.dimension;
        const location = block.location;
        const itemId = block.typeId.replace("_tray", "");
        const remainingCount = 6 - state;
        system.runTimeout(() => {
            const isCreative = player?.getGameMode() === GameMode.Creative;
            if (!isCreative && itemStack) {
                ItemAPI.damageItem(player, player.selectedSlotIndex);
            }
            dimension.setBlockType(location, "minecraft:air");
            if (!isCreative) {
                if (remainingCount > 0) {
                    const foodDrop = new ItemStack(itemId, remainingCount);
                    dimension.spawnItem(foodDrop, { x: location.x + 0.5, y: location.y + 0.5, z: location.z + 0.5 });
                }
                const bowlDrop = new ItemStack("minecraft:bowl", 1);
                dimension.spawnItem(bowlDrop, { x: location.x + 0.5, y: location.y + 0.5, z: location.z + 0.5 });
            }
        });
    }
    register(args) {
        args.blockComponentRegistry.registerCustomComponent('braziliandelight:tray', new TrayComponent());
    }
}
__decorate([
    EventAPI.register(world.beforeEvents.playerBreakBlock),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [PlayerBreakBlockBeforeEvent]),
    __metadata("design:returntype", void 0)
], TrayRegister.prototype, "playerBreak", null);
__decorate([
    EventAPI.register(system.beforeEvents.startup),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [StartupEvent]),
    __metadata("design:returntype", void 0)
], TrayRegister.prototype, "register", null);