import test from "node:test";
import assert from "node:assert/strict";
import { COUNTY_DEFINITIONS, INITIAL_DISTRICT_COUNT, createWorld, countWorld } from "../src/game/world.ts";

test("the fictional Daheng dynasty contains 22 prefectures and exactly 66 cities", () => {
  assert.equal(COUNTY_DEFINITIONS.length, 22);
  assert.equal(INITIAL_DISTRICT_COUNT, 66);
  assert.equal(COUNTY_DEFINITIONS.reduce((sum, county) => sum + county.districts, 0), 66);
});

test("the same world seed reproduces the same factions and district state", () => {
  const first = createWorld(20261122);
  const second = createWorld(20261122);
  assert.deepEqual(first.factions, second.factions);
  assert.deepEqual(first.districts, second.districts);
});

test("balanced generation creates controlled, neutral and unclaimed land", () => {
  const world = createWorld(20261122);
  const counts = countWorld(world);
  assert.equal(counts.districts, 66);
  assert.equal(counts.controlled, 36);
  assert.equal(counts.neutral, 18);
  assert.equal(counts.unclaimed, 12);
});

test("all eight major AI factions exist, while only a subset starts with territory", () => {
  const world = createWorld(20261122);
  const major = world.factions.filter(faction => faction.isMajor);
  const active = new Set(world.districts.filter(district => district.controllerId?.startsWith("major-")).map(district => district.controllerId));
  assert.equal(major.length, 8);
  assert.equal(new Set(major.map(faction => faction.name)).size, 8);
  assert.ok(active.size >= 6 && active.size <= 8);
});

test("each district has at most one controller and a separate influence map", () => {
  const world = createWorld(20261122);
  for (const district of world.districts) {
    assert.ok(district.controllerId === null || typeof district.controllerId === "string");
    assert.equal(typeof district.influences, "object");
    if (district.controllerId) assert.ok(district.influences[district.controllerId] >= 50);
  }
});

test("Ancient world generates the eight faction archetypes and complete character rosters", () => {
  const world = createWorld(20261122);
  const major = world.factions.filter(faction => faction.isMajor);
  const counts = major.reduce((result, faction) => {
    result[faction.archetype] = (result[faction.archetype] ?? 0) + 1;
    return result;
  }, {});
  assert.equal(counts["藩鎮節度"], 2);
  assert.equal(counts["商幫盟會"], 1);
  assert.equal(counts["世家門閥"], 1);
  assert.equal(counts["義軍聯盟"], 1);
  assert.equal(counts["書院清流"], 1);
  assert.equal(counts["武林門派"], 1);
  assert.equal(counts["邊軍世家"], 1);
  for (const faction of major) {
    assert.ok(world.people.some(person => person.factionId === faction.id && person.role === "勢力之主"));
    assert.ok(world.people.filter(person => person.factionId === faction.id && person.role === "核心英傑").length >= 2);
    assert.ok(world.people.filter(person => person.factionId === faction.id && person.role === "帳下英傑").length >= 3);
    assert.ok(faction.headquartersCountyId);
  }
  assert.ok(["藩鎮割據型","世家爭衡型","商路競逐型","武林結盟型","義軍四起型"].includes(world.worldTendency));
  assert.equal(world.generatorVersion, "2.0.0");
  for (const person of world.people) {
    for (const key of ["combat","intelligence","leadership","charisma","management","prestige","loyalty"]) {
      assert.ok(Number.isInteger(person[key]) && person[key] >= 0 && person[key] <= 100, `${key} must be 0-100`);
    }
  }
});

test("Ancient world preserves balanced territory counts and places active major factions at their headquarters", () => {
  const world = createWorld(20261122);
  const counts = countWorld(world);
  assert.equal(counts.controlled, 36);
  assert.equal(counts.neutral, 18);
  assert.equal(counts.unclaimed, 12);
  for (const faction of world.factions.filter(item => item.isMajor)) {
    if (world.districts.some(district => district.controllerId === faction.id)) {
      assert.ok(world.districts.some(district => district.controllerId === faction.id && district.countyId === faction.headquartersCountyId));
    }
  }
});

test("Ancient world generates wandering talents and court figures", () => {
  const world = createWorld(20261122);
  assert.equal(world.people.filter(person => person.role === "在野賢才").length, 6);
  for (const role of ["朝廷命官","州府長史","邊關守將","御史言官"]) {
    assert.equal(world.people.filter(person => person.role === role).length, 1);
  }
});
