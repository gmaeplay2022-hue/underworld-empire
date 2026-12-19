import { useMemo, useState } from "react";
import WorldGame from "./WorldGame";
import RpgMode from "./RpgMode";

type Stats = { reputation: number; trust: number; cash: number; heat: number };
type Choice = { label: string; description: string; result: string; delta: Partial<Stats>; next?: string };

const chapters = [
  {
    eyebrow: "第一章・風雪夜投書",
    title: "一封沒有署名的血書",
    location: "大衡王朝・雲嶺州・青石驛",
    date: "大衡曆一百五十四年｜冬月廿二・夜",
    paragraphs: [
      "風雪壓著驛路的枯楊。二十六歲的{displayName}站在青石驛的破窗前，望著桌上那封被血浸透一角的書信。",
      "三日前，撫養他長大的老驛丞在押糧途中遭難。留下的不是什麼金山銀山，而是一座漏雨的驛站、幾名仍願留下的老卒，以及一群對亂世沒有把握的鄉里百姓。",
      "今夜，驛外來了三撥人：一名背刀的遊俠、一位抱著藥箱的女醫、一個自稱能觀星象的落第書生。他們都說，聽聞此地有人要立旗聚義，特來一見。",
      "老驛丞的遺書只有一句：「不要只想著讓人怕你。要想清楚，等風雪過去，還有誰願意站在你身邊。」"
    ],
    prompt: "你要如何回應這個風雪之夜？",
    choices: [
      { label: "先安定自己人", description: "與老卒鄉親圍爐夜話，先穩住彼此的信任。", result: "你沒有急著對外宣示。那晚，眾人談到天明，軍心穩定了些，只是府庫依然拮据。", delta: { trust: 9, reputation: 2, cash: -2, heat: -1 } },
      { label: "拜訪鄉里父老", description: "從民心開始，聽聽鄉親真正擔心的是什麼。", result: "你走訪幾戶人家，不承諾做不到的事，只把大家的難處一一記下。鄉里對你的態度稍有改善。", delta: { reputation: 7, trust: 3, cash: -1, heat: -2 } },
      { label: "會見來投的英傑", description: "先聽三位來客的來意與本事，不急著許諾。", result: "遊俠、女醫與書生各陳所長。你沒有當場應允，卻記下了一個值得留意的名字。", delta: { reputation: 4, cash: 3, trust: -2, heat: 3 } }
    ]
  },
  {
    eyebrow: "第二章・聚義廳前",
    title: "義氣不是免費的",
    location: "大衡王朝・雲嶺州・青石驛",
    date: "大衡曆一百五十四年｜冬月廿三・晨",
    paragraphs: [
      "隔日清晨，驛站大門才開一半，便有鄉勇帶著兩名少年走進來。有人想散夥歸田，有人想把存糧分一分，也有人主張先投靠附近的藩鎮求個庇護。",
      "{displayName}望著牆上老驛丞留下的舊弓，忽然明白真正的難題不是如何擴張，而是如何讓一群出身不同的人，願意為共同的明天負責。",
      "此時，州府長史派人送來請帖，邀你出席歲末祭典；另一邊，附近義軍的使者也遞上了結盟的書信。"
    ],
    prompt: "你要把有限的時間與糧銀放在哪裡？",
    choices: [
      { label: "開倉賑濟鄉里", description: "以公開的善舉建立民心與名望。", result: "你帶著眾人修橋補路、施粥賑濟。有人仍對你保持距離，也有人第一次主動前來投效。", delta: { reputation: 8, trust: 5, cash: -3, heat: -2 } },
      { label: "召開聚義軍議", description: "釐清分工、糧銀與軍紀，避免隊伍先從內部瓦解。", result: "每個人都說出了顧慮。你們訂下簡單的軍規，並約定重大決策都要記錄在冊。", delta: { trust: 10, reputation: 2, cash: -1, heat: -1 } },
      { label: "與義軍使者周旋", description: "先摸清局勢，保留結盟空間，不做排他承諾。", result: "你聽見更多州府局勢的傳聞，也察覺對方並不完全信任你。這場會面沒有結論，卻替未來留下了空間。", delta: { reputation: 3, cash: 2, trust: -1, heat: 2 } }
    ]
  }
];

const initialStats: Stats = { reputation: 18, trust: 42, cash: 24, heat: 8 };

export default function App() {
  const [protagonistName, setProtagonistName] = useState("");
  const [mode, setMode] = useState<"home" | "world" | "story" | "rpg">("home");
  const [chapterIndex, setChapterIndex] = useState(0);
  const [stats, setStats] = useState<Stats>(initialStats);
  const [log, setLog] = useState<string[]>(["傳記尚未開始。"]);
  const [selected, setSelected] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const displayName = protagonistName.trim();
  const chapter = chapters[chapterIndex];
  const completed = chapterIndex >= chapters.length;
  const progress = useMemo(() => Math.round((chapterIndex / chapters.length) * 100), [chapterIndex]);

  function choose(choice: Choice, index: number) {
    if (showResult) return;
    setSelected(index);
    setStats(current => ({
      reputation: Math.max(0, current.reputation + (choice.delta.reputation ?? 0)),
      trust: Math.max(0, Math.min(100, current.trust + (choice.delta.trust ?? 0))),
      cash: Math.max(0, current.cash + (choice.delta.cash ?? 0)),
      heat: Math.max(0, Math.min(100, current.heat + (choice.delta.heat ?? 0)))
    }));
    setLog(current => [choice.result, ...current]);
    setShowResult(true);
  }

  function next() {
    setChapterIndex(value => value + 1);
    setSelected(null);
    setShowResult(false);
  }

  function restart() {
    setChapterIndex(0);
    setStats(initialStats);
    setLog([`故事開始：${displayName}接下了老驛丞留下的義旗。`]);
    setSelected(null);
    setShowResult(false);
  }

  return mode === "home" ? (()=>{let save:any=null;try{save=JSON.parse(localStorage.getItem("pojun")||"null")}catch{}
 return <main className="shell"><section className="panel">
 <div className="kicker">破軍行 POJUN XING・武俠RPG</div>
 <h1>斷刀少年，熱血江湖</h1>
 <p>陳破軍，邊關將門之後。父親戰死被誣通敵，陳家被抄，他持父親斷刀與半塊兵符下山，查冤案、闖江湖、戰群雄。</p>
 <p>主角等級 Lv{save?.level??1}｜生命 {save?.hp??120}/{save?.maxHp??120}｜內力 {save?.mp??30}/{save?.maxMp??30}｜第一章・斷刀覺醒</p>
 <button className="primary" onClick={()=>setMode("rpg")}>進入第一章・斷刀覺醒 →</button>
 <button onClick={()=>{localStorage.removeItem("pojun");setMode("rpg")}}>重新開始</button>
 <p>破軍刀法・回合制戰鬥・升級成長・江湖章節</p>
 <button onClick={()=>setMode("world")}>天下策略（舊SLG）</button>
 </section></main>})() : mode === "rpg" ? <RpgMode onBack={() => setMode("home")} /> : mode === "world" ? <WorldGame onRpg={() => setMode("rpg")} onStory={(name) => { setProtagonistName(name); setLog([`故事開始：${name}接下了老驛丞留下的義旗。`]); setMode("story"); }} /> : !displayName ? (
    <main className="shell"><section className="panel"><div className="kicker">故事篇章・人物設定</div><h1>書寫你的英雄傳</h1><p>請輸入主角姓名。姓名是唯一可自訂的角色欄位；出身固定為雲嶺州青石驛的驛丞之家。</p><form onSubmit={(event) => { event.preventDefault(); const field = new FormData(event.currentTarget).get("protagonistName"); if (typeof field === "string" && field.trim()) setProtagonistName(field.trim()); }}><label>主角姓名<input name="protagonistName" required maxLength={20} autoComplete="off" /></label><button className="primary" type="submit">提筆入傳 →</button></form><button onClick={() => setMode("world")}>返回天下入口</button></section></main>
  ) : (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark">義</span><span>SHANHE JUYI<small>山河聚義・故事篇章</small></span></a>
        <div className="top-actions"><button className="mode-pill" onClick={() => setMode("world")}>天下地圖</button><span className="mode-pill">單人傳記</span><span className="chapter-count">第 {Math.min(chapterIndex + 1, chapters.length)} / {chapters.length} 章</span></div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <div className="kicker"><span /> SHANHE JUYI · 大衡末年英雄錄</div>
          <h1>山河聚義</h1>
          <p>山河破碎，英傑四起。真正的天下，從人心開始。</p>
        </div>
        <div className="hero-stamp"><span>大衡末年</span><strong>聚義</strong><small>英雄錄・卷一</small></div>
      </section>

      <section className="status-grid" aria-label="主角狀態">
        <Stat label="名望" value={stats.reputation} suffix="點" note="鄉里與諸侯觀感" />
        <Stat label="軍心" value={stats.trust} suffix="%" note="帳下英傑的信任" />
        <Stat label="府庫存銀" value={stats.cash} suffix="兩" note="虛構遊戲數值" />
        <Stat label="朝廷關注" value={stats.heat} suffix="%" note="詔令與州府壓力" />
      </section>

      <div className="progress-wrap"><div className="progress-label"><span>傳記進度</span><b>{progress}%</b></div><div className="progress"><i style={{ width: progress + "%" }} /></div></div>

      {completed ? (
        <section className="ending panel">
          <div className="kicker">序章既畢</div>
          <h2>序章告一段落</h2>
          <p>{displayName}的傳記才剛開始。你已經做出最初的選擇，也為這支新立的義軍定下了第一個方向。</p>
          <p className="muted">後續章節將延伸英傑招募、據點經營、諸侯外交與多線結局。這是目前可遊玩的序章版本。</p>
          <button className="primary" onClick={restart}>重讀序章</button>
        </section>
      ) : (
        <div className="game-layout">
          <article className="story panel">
            <div className="story-meta"><span>{chapter.eyebrow}</span><span>{chapter.date}</span></div>
            <div className="scene-image"><div className="scene-overlay"><span>第{chapterIndex + 1}</span><b>{chapter.location}</b></div></div>
            <h2>{chapter.title}</h2>
            <div className="narrative">{chapter.paragraphs.map((p, i) => <p key={i}>{p.replaceAll("{displayName}", displayName)}</p>)}</div>
            <div className="choice-area">
              <h3>{chapter.prompt}</h3>
              <div className="choices">
                {chapter.choices.map((choice, i) => (
                  <button key={choice.label} className={selected === i ? "choice selected" : "choice"} onClick={() => choose(choice, i)} disabled={showResult}>
                    <span className="choice-number">0{i + 1}</span><span className="choice-text"><b>{choice.label}</b><small>{choice.description}</small></span><span className="choice-arrow">↗</span>
                  </button>
                ))}
              </div>
            </div>
            {showResult && <div className="result-box"><div className="kicker">你的抉擇，牽動人心</div><p>{chapter.choices[selected!].result}</p><button className="primary" onClick={next}>{chapterIndex === chapters.length - 1 ? "查看序章結尾" : "進入下一章"} →</button></div>}
          </article>

          <aside className="side-column">
            <section className="panel character">
              <div className="section-head"><span>盟主檔案</span><span className="live-dot">● 傳記進行中</span></div>
              <div className="portrait"><span>{displayName.slice(0, 1)}</span><i>大衡英傑</i></div>
              <h3>{displayName}</h3><p className="role">新立義軍盟主</p>
              <div className="bio-row"><span>年齡</span><b>二十六歲</b></div>
              <div className="bio-row"><span>出身</span><b>雲嶺州・青石驛</b></div>
              <div className="bio-row"><span>性格</span><b>沉穩、重義、知進退</b></div>
              <div className="bio-row"><span>目標</span><b>聚攏英傑、守護鄉里</b></div>
            </section>
            <section className="panel journal">
              <div className="section-head"><span>傳記紀錄</span><span className="record-count">{log.length} 條</span></div>
              {log.slice(0, 4).map((item, i) => <div className="log-item" key={i}><i />{item}</div>)}
            </section>
            <section className="notice"><b>虛構故事聲明</b><p>王朝、人物、勢力與事件皆為原創虛構。遊戲以抽象策略數值呈現亂世中的權力、人心與抉擇。</p></section>
          </aside>
        </div>
      )}
      <footer><span>SHANHE JUYI</span><span>大衡王朝架空世界 · 原創虛構作品</span></footer>
    </main>
  );
}

function Stat({ label, value, suffix, note }: { label: string; value: number; suffix: string; note: string }) {
  return <div className="stat"><span>{label}</span><strong>{value}<small>{suffix}</small></strong><em>{note}</em></div>;
}