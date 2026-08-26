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
import { EventAPI } from "../../lib/EventAPI";

const leafLogCache = new Map();
const MAX_CACHE_CAPACITY = 5000;
const pendingDecayTasks = [];

const LOG_BLOCK_IDS = new Set([
    "minecraft:oak_log", "minecraft:spruce_log", "minecraft:birch_log", "minecraft:jungle_log",
    "minecraft:acacia_log", "minecraft:dark_oak_log", "minecraft:mangrove_log", "minecraft:cherry_log", "minecraft:pale_oak_log",
    "minecraft:stripped_oak_log", "minecraft:stripped_spruce_log", "minecraft:stripped_birch_log",
    "minecraft:stripped_jungle_log", "minecraft:stripped_acacia_log", "minecraft:stripped_dark_oak_log",
    "minecraft:stripped_mangrove_log", "minecraft:stripped_cherry_log", "minecraft:stripped_pale_oak_log",
    "minecraft:oak_wood", "minecraft:spruce_wood", "minecraft:birch_wood", "minecraft:jungle_wood",
    "minecraft:acacia_wood", "minecraft:dark_oak_wood", "minecraft:mangrove_wood", "minecraft:cherry_wood", "minecraft:pale_oak_wood"
]);

const radiusSearchOffsets = {};
for (let searchRange = 1; searchRange <= 6; searchRange++) {
    const offsetEntries = [];
    for (let offsetX = -searchRange; offsetX <= searchRange; offsetX++) {
        for (let offsetY = -searchRange; offsetY <= searchRange; offsetY++) {
            for (let offsetZ = -searchRange; offsetZ <= searchRange; offsetZ++) {
                offsetEntries.push({ x: offsetX, y: offsetY, z: offsetZ, distance: Math.abs(offsetX) + Math.abs(offsetY) + Math.abs(offsetZ) });
            }
        }
    }
    offsetEntries.sort((first, second) => first.distance - second.distance);
    radiusSearchOffsets[searchRange] = offsetEntries.map(entry => ({ x: entry.x, y: entry.y, z: entry.z }));
}

function checkNearbyLog(leafBlock, searchRadius) {
    const blockPos = leafBlock.location;
    const cacheIdentifier = `${blockPos.x},${blockPos.y},${blockPos.z},${searchRadius}`;
    if (leafLogCache.has(cacheIdentifier)) {
        const isCachedLogFound = leafLogCache.get(cacheIdentifier);
        leafLogCache.delete(cacheIdentifier);
        leafLogCache.set(cacheIdentifier, isCachedLogFound);
        return isCachedLogFound;
    }
    let isLogNearby = false;
    const offsetList = radiusSearchOffsets[searchRadius] || [];
    for (let idx = 0; idx < offsetList.length; idx++) {
        const offset = offsetList[idx];
        const targetPos = { x: blockPos.x + offset.x, y: blockPos.y + offset.y, z: blockPos.z + offset.z };
        if (!leafBlock.dimension.isChunkLoaded(targetPos)) continue;
        const neighborBlock = leafBlock.dimension.getBlock(targetPos);
        if (!neighborBlock) continue;
        if (LOG_BLOCK_IDS.has(neighborBlock.typeId) || neighborBlock.hasTag("log")) {
            isLogNearby = true;
            break;
        }
    }
    leafLogCache.set(cacheIdentifier, isLogNearby);
    if (leafLogCache.size > MAX_CACHE_CAPACITY) leafLogCache.delete(leafLogCache.keys().next().value);
    return isLogNearby;
}

function processDecayQueue() {
    if (pendingDecayTasks.length === 0) return;
    if (pendingDecayTasks.length > 3000) pendingDecayTasks.length = 1500;
    const taskBatchSize = Math.min(pendingDecayTasks.length, 240);
    for (let i = 0; i < taskBatchSize; i++) {
        const task = pendingDecayTasks.shift();
        if (!task || !task.block) continue;
        const { block: targetLeaf, radius, loot: lootTablePath } = task;
        if (!targetLeaf.dimension.isChunkLoaded(targetLeaf.location)) continue;
        try {
            if (targetLeaf.permutation.getState("braziliandelight:player_placed")) continue;
        } catch (ignoredError) { }
        if (!checkNearbyLog(targetLeaf, radius)) {
            const dropPos = typeof targetLeaf.center === "function" ? targetLeaf.center() : { x: targetLeaf.location.x + 0.5, y: targetLeaf.location.y + 0.5, z: targetLeaf.location.z + 0.5 };
            targetLeaf.dimension.setBlockType(targetLeaf.location, "minecraft:air");
            if (lootTablePath) {
                const formattedLoot = lootTablePath.replace("loot_tables/", "").replace(".json", "");
                targetLeaf.dimension.runCommand(`loot spawn ${dropPos.x} ${dropPos.y} ${dropPos.z} loot "${formattedLoot}"`);
            }
        }
    }
}

system.runInterval(processDecayQueue, 2);
system.runInterval(() => { pendingDecayTasks.length = 0; leafLogCache.clear(); }, 3600);

class LeafDecayComponent {
    constructor() {
        this.beforeOnPlayerPlace = this.beforeOnPlayerPlace.bind(this);
        this.onRandomTick = this.onRandomTick.bind(this);
    }
    beforeOnPlayerPlace(eventData) {
        eventData.permutationToPlace = eventData.permutationToPlace.withState("braziliandelight:player_placed", true);
    }
    onRandomTick(eventData, customContext) {
        const leafBlock = eventData.block;
        try {
            if (leafBlock.permutation.getState("braziliandelight:player_placed")) return;
        } catch (err) {
            return;
        }
        if (Math.random() < 0.10) return;
        const componentParams = customContext?.params;
        pendingDecayTasks.push({ block: leafBlock, radius: componentParams?.radius ?? 2, loot: componentParams?.loot });
    }
}

export class LeafDecayRegister {
    register(startupEvent) {
        startupEvent.blockComponentRegistry.registerCustomComponent("braziliandelight:leaf_decay", new LeafDecayComponent());
    }
}

__decorate([
    EventAPI.register(system.beforeEvents.startup),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [StartupEvent]),
    __metadata("design:returntype", void 0)
], LeafDecayRegister.prototype, "register", null);