var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { StartupEvent, system } from "@minecraft/server";
import { ItemAPI } from "../../lib/ItemAPI";
import { EventAPI } from "../../lib/EventAPI";
import { takeItem } from "../../lib/ItemUtil";
import { hasLimitedMaterials } from "../../lib/EntityUtil";
class YerbaMateBushComponent {
    constructor() {
        this.onPlayerInteract = this.onPlayerInteract.bind(this);
    }
    onPlayerInteract(args) {
        const block = args.block;
        const player = args.player;
        if (!player) return;
        const inventory = player.getComponent("inventory");
        const container = inventory?.container;
        if (!container) return;
        const itemStack = container?.getItem(player.selectedSlotIndex);
        if (itemStack?.typeId !== "minecraft:bone_meal") return;
        block.dimension.spawnParticle("minecraft:crop_growth_emitter", {
            x: block.location.x + 0.5,
            y: block.location.y + 0.5,
            z: block.location.z + 0.5
        });
        player.playSound("item.bone_meal.use", block.location);
        ItemAPI.spawn(block, "braziliandelight:yerba_mate_leaves", 1);
        if (hasLimitedMaterials(player)) {
            takeItem(container, player.selectedSlotIndex, 1);
        }
    }
}

export class YerbaMateBushRegister {
    register(args) {
        args.blockComponentRegistry.registerCustomComponent('braziliandelight:yerba_mate_bush', new YerbaMateBushComponent());
    }
}

__decorate([
    EventAPI.register(system.beforeEvents.startup),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [StartupEvent]),
    __metadata("design:returntype", void 0)
], YerbaMateBushRegister.prototype, "register", null);