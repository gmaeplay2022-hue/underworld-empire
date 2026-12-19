import test from "node:test";
import assert from "node:assert/strict";
import { createWorld } from "../src/game/world.ts";
import { exportWorld, parseWorldExport, migrateWorld } from "../src/game/storage.ts";

test("portable JSON export round-trips a complete Shanhe Juyi world", () => {
  const world = createWorld(20261122);
  const restored = parseWorldExport(exportWorld(world));
  assert.equal(restored.seed, world.seed);
  assert.equal(restored.name, world.name);
  assert.equal(restored.day, world.day);
  assert.equal(restored.factions.length, world.factions.length);
  assert.equal(restored.people.length, world.people.length);
  assert.equal(restored.districts.length, 66);
});

test("legacy raw world JSON remains importable", () => {
  const world = createWorld(20261122);
  const restored = parseWorldExport(JSON.stringify(world));
  assert.equal(restored.seed, world.seed);
  assert.equal(restored.schemaVersion, 2);
});

test("invalid or incomplete JSON saves are rejected", () => {
  assert.throws(() => parseWorldExport("{not-json"));
  assert.throws(() => parseWorldExport(JSON.stringify({ format: "jianghu-save", formatVersion: 1, world: { name: "broken" } })));
  assert.throws(() => migrateWorld(null));
});

test("legacy modern saves migrate into the ancient Shanhe Juyi world", () => {
  const legacy = createWorld(4242);
  legacy.name = "江湖世界・4242";
  legacy.generatorVersion = "1.3.0";
  legacy.worldTendency = "商業競逐型";
  legacy.counties[0].name = "台北市";
  legacy.counties[0].region = "北部";
  legacy.districts.forEach((d, i) => { d.name = "舊地盤" + i; });
  legacy.factions[0].name = "青岑商會";
  legacy.factions[0].archetype = "商業勢力";
  legacy.factions[0].founded = 2001;
  legacy.people[0].role = "領導者";
  legacy.people[0].skills = ["組織管理", "公共關係"];
  legacy.people[1].role = "核心幹部";
  legacy.player = { organizationName: "新生組織", leaderName: "測試盟主", startDistrictId: legacy.districts[0].id, birthplace: "新竹縣新豐鄉" };
  legacy.events = [{ id: "old-1", day: 1, category: "community", title: "地方週報", description: "台灣組織在地盤投入社區活動，資金充足。" }];
  legacy.history = ["玩家組織於台北市建立，取得地盤管理權。"];
  legacy.squads = [{ id: "squad-1", name: "地方行動小隊 1", leaderPersonId: legacy.people[0].id, memberPersonIds: [legacy.people[0].id], morale: 80, locationDistrictId: legacy.districts[0].id, purpose: "district" }];
  const restored = parseWorldExport(JSON.stringify({ format: "jianghu-save", formatVersion: 1, world: legacy }));
  assert.equal(restored.generatorVersion, "2.0.0");
  assert.equal(restored.name, "大衡天下・4242");
  assert.equal(restored.worldTendency, "商路競逐型");
  assert.equal(restored.counties[0].name, "衡京府");
  assert.equal(restored.districts[0].name, "衡京城");
  assert.equal(restored.factions[0].archetype, "商幫盟會");
  assert.ok(restored.factions[0].founded < 300);
  assert.equal(restored.people[0].role, "勢力之主");
  assert.deepEqual(restored.people[0].skills, ["治軍練兵", "招賢納士"]);
  assert.equal(restored.people[1].role, "核心英傑");
  assert.equal(restored.player.organizationName, "新立義軍");
  assert.equal(restored.player.birthplace, "雲嶺州青石驛");
  assert.equal(restored.squads[0].name, "義軍營伍 1");
  const serialized = JSON.stringify(restored);
  for (const modern of ["台灣", "台北市", "新竹縣", "地盤", "社區", "資金", "領導者", "核心幹部"]) {
    assert.ok(!serialized.includes(modern), `legacy term should be migrated away: ${modern}`);
  }
  assert.equal(JSON.parse(exportWorld(restored)).format, "shanhe-save");
});
