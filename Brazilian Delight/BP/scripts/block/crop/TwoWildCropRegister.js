var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { BlockPermutation, Direction, StartupEvent, system } from "@minecraft/server";
import { hasLimitedMaterials } from "../../lib/EntityUtil";
import { takeItem } from "../../lib/ItemUtil";
import { EventAPI } from "../../lib/EventAPI";
class TwoWildCropComponent {
    constructor() {
        this.onTick = this.onTick.bind(this);
        this.beforeOnPlayerPlace = this.beforeOnPlayerPlace.bind(this);
    }
    beforeOnPlayerPlace(args) {
        const { block, player, dimension } = args;
        if (!player) return;
        const inventory = player.getComponent("inventory");
        const container = inventory?.container;
        const itemStack = container?.getItem(player.selectedSlotIndex);
        if (!itemStack || args.face !== Direction.Up) return;
        const baseId = itemStack.typeId;
        const bottomId = `${baseId}_bottom`;
        const topId = `${baseId}_top`;
        const blockAbove = block.above();
        if (!blockAbove || !blockAbove.isAir) return;
        args.cancel = true;
        system.run(() => {
            if (!player) return;
            block.setPermutation(BlockPermutation.resolve(bottomId, {
                "farmersdelight:init": true
            }));
            blockAbove.setPermutation(BlockPermutation.resolve(topId, {
                "farmersdelight:init": true
            }));
            dimension.playSound("dig.grass", block.location);
            if (hasLimitedMaterials(player)) {
                takeItem(container, player.selectedSlotIndex);
            }
        });
    }
    onTick(args) {
        const block = args.block;
        const currentId = block.typeId;
        if (currentId.endsWith("_bottom")) {
            const expectedTopId = currentId.replace("_bottom", "_top");
            const blockAbove = block.above();
            if (!blockAbove || blockAbove.typeId !== expectedTopId) {
                this.destroyBlock(block);
            }
        }
        else if (currentId.endsWith("_top")) {
            const expectedBottomId = currentId.replace("_top", "_bottom");
            const blockBelow = block.below();
            if (!blockBelow || blockBelow.typeId !== expectedBottomId) {
                this.destroyBlock(block);
            }
        }
    }
    destroyBlock(block) {
        const { x, y, z } = block.location;
        block.dimension.runCommand(`setblock ${x} ${y} ${z} air destroy`);
    }
}
export class TwoWildCropRegister {
    register(args) {
        args.blockComponentRegistry.registerCustomComponent('braziliandelight:two_wild_crop', new TwoWildCropComponent());
    }
}
__decorate([
    EventAPI.register(system.beforeEvents.startup),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [StartupEvent]),
    __metadata("design:returntype", void 0)
], TwoWildCropRegister.prototype, "register", null);