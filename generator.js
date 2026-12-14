(() => {
  "use strict";

  const LETTERS = ["A", "B", "C", "D"];
  const CHAPTERS = {
    CH2: "Đầu Ch2 (Tiến trình & CPU)",
    SYNC: "Đồng bộ hóa",
    MEM: "Quản lý bộ nhớ",
    IO: "Vào/Ra & Đĩa",
    FS: "Hệ thống File",
  };

  // ===== RANDOM & FORMATTING HELPERS =====
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pick(arr) {
    return arr[randInt(0, arr.length - 1)];
  }

  function fisherYates(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function fmtNum(val) {
    if (!Number.isFinite(val)) return "0";
    const rounded = Math.round(val * 100) / 100;
    return Number.isInteger(rounded) ? String(rounded) : String(rounded);
  }

  /**
   * Xây dựng đối tượng câu hỏi với 4 đáp án A/B/C/D đảm bảo duy nhất, không rỗng, không NaN/undefined,
   * và đã xáo trộn Fisher-Yates.
   */
  function buildQuestion({ chapter, question, table, correctText, distractors, explanation }) {
    const cleanCorrect = String(correctText).trim();
    const seen = new Set([cleanCorrect.toLowerCase()]);
    const uniqueDistractors = [];

    for (const raw of distractors) {
      const s = String(raw).trim();
      if (!s || s === "NaN" || s === "undefined" || s.includes("NaN") || s.includes("undefined")) {
        continue;
      }
      const key = s.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        uniqueDistractors.push(s);
      }
      if (uniqueDistractors.length === 3) break;
    }

    // Fallback an toàn nếu nhiễu vẫn chưa đủ 3 phương án
    let padStep = 1;
    while (uniqueDistractors.length < 3) {
      const fallback = `${cleanCorrect} (sai lệch +${padStep})`;
      padStep++;
      if (!seen.has(fallback.toLowerCase())) {
        seen.add(fallback.toLowerCase());
        uniqueDistractors.push(fallback);
      }
    }

    const pool = fisherYates([
      { text: cleanCorrect, isCorrect: true },
      ...uniqueDistractors.map((t) => ({ text: t, isCorrect: false })),
    ]);

    const options = {};
    let correctLetter = "A";
    pool.forEach((entry, idx) => {
      const letter = LETTERS[idx];
      options[letter] = entry.text;
      if (entry.isCorrect) correctLetter = letter;
    });

    const obj = {
      id: 0,
      chapter,
      inScope: chapter !== CHAPTERS.CH2,
      multi: false,
      question,
      options,
      correct: [correctLetter],
      explanation,
      source: "Sinh tự động",
      originBadge: "Sinh tự động",
    };
    if (table) obj.table = table;
    return obj;
  }

  function makeNumericDistractors(correctVal, unit, candidates, minVal = 0) {
    const out = [];
    const seen = new Set([fmtNum(correctVal)]);
    const tryAdd = (v) => {
      if (!Number.isFinite(v) || v < minVal) return;
      const f = fmtNum(v);
      if (!seen.has(f)) {
        seen.add(f);
        out.push(unit ? `${f} ${unit}` : f);
      }
    };
    candidates.forEach(tryAdd);
    const step = Number.isInteger(correctVal) ? 1 : 0.5;
    for (let k = 1; out.length < 3 && k <= 20; k++) {
      tryAdd(correctVal + k * step);
      tryAdd(correctVal - k * step);
    }
    return out;
  }

  // =========================================================================
  // 1. ĐẦU CH2 (TIẾN TRÌNH & CPU): FCFS / SJF không ưu tiên / Round Robin
  // =========================================================================
  function genCpuScheduling() {
    const algo = pick(["FCFS", "SJF", "RR"]);
    const metric = pick(["AWT", "ATT"]); // Average Waiting Time / Average Turnaround Time
    const n = pick([3, 4]);

    const procs = [];
    let arrCursor = 0;
    for (let i = 0; i < n; i++) {
      if (i === 0) {
        arrCursor = 0;
      } else {
        arrCursor += randInt(0, 3);
      }
      procs.push({
        name: `P${i + 1}`,
        arrival: arrCursor,
        burst: randInt(2, 9),
      });
    }

    const quantum = algo === "RR" ? pick([2, 3, 4]) : 0;
    const completion = {};
    const timeline = [];

    if (algo === "FCFS") {
      let t = 0;
      procs.forEach((p) => {
        if (t < p.arrival) t = p.arrival;
        const start = t;
        t += p.burst;
        completion[p.name] = t;
        timeline.push(`${p.name}[${start}→${t}]`);
      });
    } else if (algo === "SJF") {
      const done = new Set();
      let t = 0;
      while (done.size < n) {
        const ready = procs.filter((p) => !done.has(p.name) && p.arrival <= t);
        if (ready.length === 0) {
          const nextArr = Math.min(...procs.filter((p) => !done.has(p.name)).map((p) => p.arrival));
          t = nextArr;
          continue;
        }
        ready.sort((a, b) => a.burst - b.burst || a.arrival - b.arrival);
        const cur = ready[0];
        const start = t;
        t += cur.burst;
        completion[cur.name] = t;
        done.add(cur.name);
        timeline.push(`${cur.name}[${start}→${t}]`);
      }
    } else {
      // Round Robin
      const rem = {};
      procs.forEach((p) => { rem[p.name] = p.burst; });
      const queue = [];
      const enqueued = new Set();
      let t = 0;
      let finished = 0;

      const pushArrived = (upTo) => {
        procs.forEach((p) => {
          if (!enqueued.has(p.name) && p.arrival <= upTo) {
            queue.push(p);
            enqueued.add(p.name);
          }
        });
      };

      pushArrived(0);
      while (finished < n) {
        if (queue.length === 0) {
          const nextP = procs.find((p) => !enqueued.has(p.name));
          t = nextP.arrival;
          pushArrived(t);
        }
        const cur = queue.shift();
        const run = Math.min(quantum, rem[cur.name]);
        const start = t;
        t += run;
        rem[cur.name] -= run;
        timeline.push(`${cur.name}[${start}→${t}]`);
        pushArrived(t);
        if (rem[cur.name] > 0) {
          queue.push(cur);
        } else {
          completion[cur.name] = t;
          finished++;
        }
      }
    }

    const waits = [];
    const turns = [];
    procs.forEach((p) => {
      const tat = completion[p.name] - p.arrival;
      const wt = tat - p.burst;
      turns.push(tat);
      waits.push(wt);
    });

    const avgWait = waits.reduce((a, b) => a + b, 0) / n;
    const avgTurn = turns.reduce((a, b) => a + b, 0) / n;
    const wrongNoArrival = procs.reduce((acc, p) => acc + completion[p.name], 0) / n;

    const targetVal = metric === "AWT" ? avgWait : avgTurn;
    const otherVal = metric === "AWT" ? avgTurn : avgWait;

    const algoLabel =
      algo === "FCFS"
        ? "FCFS (First-Come, First-Served)"
        : algo === "SJF"
        ? "SJF không ưu tiên (Non-preemptive Shortest Job First)"
        : `Round Robin (lượng tử thời gian q = ${quantum} ms)`;
    const metricLabel =
      metric === "AWT"
        ? "Thời gian chờ trung bình (Average Waiting Time)"
        : "Thời gian hoàn thành trung bình (Average Turnaround Time)";

    const table = {
      headers: ["Tiến trình", "Thời điểm đến (ms)", "Thời gian thực thi (ms)"],
      rows: procs.map((p) => [p.name, String(p.arrival), String(p.burst)]),
    };

    const question =
      `Cho bảng ${n} tiến trình sau. Hệ thống sử dụng thuật toán lập lịch CPU ${algoLabel}. ` +
      `Hãy tính ${metricLabel} của các tiến trình:`;

    const detailParts = procs.map((p, i) => {
      const ct = completion[p.name];
      return `${p.name}: CT=${ct}, TAT=${ct}-${p.arrival}=${turns[i]}, WT=${turns[i]}-${p.burst}=${waits[i]}`;
    });

    const sumUsed = metric === "AWT" ? waits.reduce((a, b) => a + b, 0) : turns.reduce((a, b) => a + b, 0);
    const explanation =
      `Biểu đồ Gantt (${algoLabel}): ${timeline.join(" → ")}.\n` +
      `Chi tiết: ${detailParts.join("; ")}.\n` +
      `${metricLabel} = (${(metric === "AWT" ? waits : turns).join(" + ")}) / ${n} = ${sumUsed} / ${n} = ${fmtNum(targetVal)} ms.`;

    const distractors = makeNumericDistractors(
      targetVal,
      "ms",
      [otherVal, wrongNoArrival, targetVal + 1, targetVal - 1, targetVal + 0.5, targetVal + 1.5],
      0
    );

    return buildQuestion({
      chapter: CHAPTERS.CH2,
      question,
      table,
      correctText: `${fmtNum(targetVal)} ms`,
      distractors,
      explanation,
    });
  }

  // =========================================================================
  // 2. ĐỒNG BỘ HÓA: (a) Mô phỏng Semaphore Down/Up, (b) Chống Deadlock
  // =========================================================================
  function genSemaphoreSim() {
    const initVal = randInt(1, 3);
    const opCount = randInt(5, 7);
    const ops = [];
    // Đảm bảo có đủ cả Down và Up để tình huống phong phú
    let downs = 0;
    let ups = 0;
    for (let i = 0; i < opCount; i++) {
      const isDown = i < 2 ? true : Math.random() < 0.62;
      if (isDown) {
        ops.push("Down(S)");
        downs++;
      } else {
        ops.push("Up(S)");
        ups++;
      }
    }
    if (ups === 0) {
      ops[opCount - 1] = "Up(S)";
    }
    if (downs < 2) {
      ops[0] = "Down(S)";
      ops[1] = "Down(S)";
    }

    let val = initVal;
    const steps = [`Ban đầu S.value = ${initVal}`];
    ops.forEach((op) => {
      if (op === "Down(S)") {
        val -= 1;
        steps.push(`Down → ${val}`);
      } else {
        val += 1;
        steps.push(`Up → ${val}`);
      }
    });

    const blocked = val < 0 ? Math.abs(val) : 0;
    const formatAns = (v, b) => `S.value = ${v}; số tiến trình bị chặn = ${b}`;
    const correctText = formatAns(val, blocked);

    const distractors = [
      formatAns(val + 1, Math.max(0, -(val + 1))),
      formatAns(val - 1, Math.max(0, -(val - 1))),
      formatAns(val, blocked === 0 ? Math.max(1, initVal) : 0),
      formatAns(Math.max(0, val), blocked + 1),
      formatAns(val, blocked + 1),
    ];

    const question =
      `Cho một Counting Semaphore S có giá trị khởi tạo S.value = ${initVal} (hàng đợi chờ rỗng). ` +
      `Các tiến trình lần lượt thực hiện tuần tự chuỗi thao tác: ${ops.join(" → ")}. ` +
      `Hỏi sau khi kết thúc chuỗi thao tác trên, giá trị S.value và số tiến trình đang bị chặn (blocked) trong hàng đợi của S là bao nhiêu?`;

    const explanation =
      `Theo cơ chế Semaphore (Down giảm S.value đi 1, nếu S.value < 0 tiến trình bị chặn; Up tăng S.value lên 1, nếu S.value ≤ 0 đánh thức 1 tiến trình): ` +
      `${steps.join("; ")}. Kết quả cuối: S.value = ${val}, số tiến trình đang bị chặn = ${blocked}.`;

    return buildQuestion({
      chapter: CHAPTERS.SYNC,
      question,
      correctText,
      distractors,
      explanation,
    });
  }

  function genDeadlockResourceMin() {
    const n = randInt(3, 8);
    const m = randInt(2, 6);
    const resType = pick(["khung trang (frame)", "ổ băng từ (tape drive)", "máy in (printer)", "đơn vị tài nguyên R"]);
    const ans = n * (m - 1) + 1;

    const question =
      `Một hệ thống có ${n} tiến trình hoạt động đồng thời, mỗi tiến trình cần tối đa ${m} ${resType} để hoàn thành công việc. ` +
      `Cần có tối thiểu bao nhiêu ${resType} để hệ thống đảm bảo không bao giờ xảy ra Deadlock?`;

    const explanation =
      `Trường hợp xấu nhất: cả ${n} tiến trình đều đang giữ (${m} − 1) = ${m - 1} ${resType} (tổng ${n} × ${m - 1} = ${n * (m - 1)}). ` +
      `Chỉ cần thêm đúng 1 ${resType} nữa sẽ có ít nhất 1 tiến trình đủ ${m} để chạy xong và giải phóng tài nguyên ⇒ Tối thiểu = ${n} × (${m} − 1) + 1 = ${ans}.`;

    const distractors = makeNumericDistractors(
      ans,
      "",
      [n * m, n * (m - 1), n * m - 1, n * (m - 1) + 2, n + m],
      1
    );

    return buildQuestion({
      chapter: CHAPTERS.SYNC,
      question,
      correctText: String(ans),
      distractors,
      explanation,
    });
  }

  // =========================================================================
  // 3. QUẢN LÝ BỘ NHỚ (5 DẠNG)
  // =========================================================================
  function genPagingBits() {
    const sub = pick(["virtualPages", "twoLevelPageSize", "physicalBits"]);

    if (sub === "virtualPages") {
      const vBits = pick([24, 32, 36, 40, 48]);
      const pBits = pick([10, 11, 12, 13, 14]); // 1KB..16KB
      const pageKB = 1 << (pBits - 10);
      const numPageBits = vBits - pBits;
      const correctText = `2^${numPageBits}`;

      const question =
        `Một máy tính có không gian địa chỉ ảo ${vBits} bits và kích thước mỗi trang (page size) là ${pageKB} KB. ` +
        `Hỏi không gian địa chỉ ảo này có tối đa bao nhiêu trang ảo?`;
      const explanation =
        `Kích thước 1 trang = ${pageKB} KB = 2^${pBits} bytes ⇒ số bit offset = ${pBits} bits. ` +
        `Số bit đánh số trang ảo = ${vBits} − ${pBits} = ${numPageBits} bits ⇒ Số trang ảo tối đa = 2^${numPageBits}.`;

      return buildQuestion({
        chapter: CHAPTERS.MEM,
        question,
        correctText,
        distractors: [`2^${numPageBits - 1}`, `2^${numPageBits + 1}`, `2^${numPageBits - 2}`, `2^${numPageBits + 2}`],
        explanation,
      });
    }

    if (sub === "twoLevelPageSize") {
      const pt1 = pick([8, 9, 10, 11]);
      const pt2 = pick([8, 9, 10, 11]);
      const offsetBits = 32 - pt1 - pt2; // 10..16
      const pageKB = 1 << (offsetBits - 10);
      const correctText = `${pageKB} KB`;

      const question =
        `Một hệ thống dùng địa chỉ ảo 32 bits với bảng trang 2 mức, trong đó bảng trang mức 1 dùng ${pt1} bits và bảng trang mức 2 dùng ${pt2} bits. ` +
        `Kích thước của mỗi trang nhớ (page size) là bao nhiêu?`;
      const explanation =
        `Số bit dành cho offset = 32 − ${pt1} − ${pt2} = ${offsetBits} bits ⇒ Kích thước mỗi trang = 2^${offsetBits} bytes = ${pageKB} KB.`;

      const candKBs = [1, 2, 4, 8, 16, 32, 64].filter((x) => x !== pageKB);
      const distractors = fisherYates(candKBs).slice(0, 3).map((x) => `${x} KB`);

      return buildQuestion({
        chapter: CHAPTERS.MEM,
        question,
        correctText,
        distractors,
        explanation,
      });
    }

    // physicalBits
    const frameExp = pick([12, 13, 14, 15, 16]); // 4096..65536 frames
    const offsetExp = pick([10, 11, 12, 13]); // 1024..8192 bytes
    const frames = 1 << frameExp;
    const frameBytes = 1 << offsetExp;
    const totalBits = frameExp + offsetExp;

    const question =
      `Một máy tính cung cấp ${frames} khung trang (page frames) vật lý và kích thước mỗi khung trang là ${frameBytes} bytes. ` +
      `Độ dài của địa chỉ vật lý là bao nhiêu bits?`;
    const explanation =
      `Số bit đánh số khung trang = log2(${frames}) = ${frameExp} bits; số bit offset = log2(${frameBytes}) = ${offsetExp} bits ` +
      `⇒ Độ dài địa chỉ vật lý = ${frameExp} + ${offsetExp} = ${totalBits} bits.`;

    const distractors = makeNumericDistractors(totalBits, "bits", [totalBits - 2, totalBits - 1, totalBits + 1, totalBits + 2], 8);
    return buildQuestion({
      chapter: CHAPTERS.MEM,
      question,
      correctText: `${totalBits} bits`,
      distractors,
      explanation,
    });
  }

  function genHexTwoLevelSplit() {
    const pt1 = randInt(1, 15);
    const pt2 = randInt(1, 31);
    const offset = randInt(1, 255);
    const addr = (((pt1 << 22) | (pt2 << 12) | offset) >>> 0);
    const hexStr = "0x" + addr.toString(16).toUpperCase().padStart(8, "0");
    const bin32 = addr.toString(2).padStart(32, "0");
    const b1 = bin32.slice(0, 10);
    const b2 = bin32.slice(10, 20);
    const b3 = bin32.slice(20);

    const fmt = (a, b, c) => `PT1 = ${a}; PT2 = ${b}; offset = ${c}`;
    const correctText = fmt(pt1, pt2, offset);

    const question =
      `Giả sử không gian địa chỉ ảo 2^32 bytes, kích thước trang 2^12 bytes (4 KB), sử dụng bảng trang 2 mức (10 bits cho PT1, 10 bits cho PT2, 12 bits cho offset). ` +
      `Nếu địa chỉ ảo ở hệ 16 là ${hexStr}, giá trị của PT1, PT2 và offset ở hệ thập phân lần lượt là bao nhiêu?`;

    const explanation =
      `Đổi ${hexStr} sang nhị phân 32-bit và tách theo cấu trúc 10 | 10 | 12: ${b1} | ${b2} | ${b3}. ` +
      `Chuyển sang hệ 10: PT1 = ${pt1}, PT2 = ${pt2}, offset = ${offset}.`;

    const distractors = [
      fmt(pt1 * 2, pt2, offset),
      fmt(pt1, pt2 + 1, offset),
      fmt(pt1 + 1, Math.max(0, pt2 - 1), offset),
      fmt(pt2, pt1, offset),
      fmt(pt1, pt2, offset + 1),
    ];

    return buildQuestion({
      chapter: CHAPTERS.MEM,
      question,
      correctText,
      distractors,
      explanation,
    });
  }

  function genPageReplacement() {
    const algo = pick(["FIFO", "LRU", "Optimal"]);
    const numFrames = pick([3, 4]);
    const seqLen = randInt(10, 12);
    const maxPage = numFrames + 3;
    const seq = [];
    for (let i = 0; i < seqLen; i++) {
      let p = randInt(1, maxPage);
      // Hạn chế lặp ngay lập tức để bài sinh động hơn
      if (i > 0 && p === seq[i - 1] && Math.random() < 0.7) {
        p = ((p % maxPage) + 1);
      }
      seq.push(p);
    }

    const frames = [];
    let faults = 0;
    const trace = [];

    if (algo === "FIFO") {
      let ptr = 0;
      seq.forEach((page) => {
        if (frames.includes(page)) {
          trace.push(`${page}(Hit)`);
        } else {
          faults++;
          if (frames.length < numFrames) {
            frames.push(page);
            trace.push(`${page}(F${faults}: [${frames.join(",")}])`);
          } else {
            const victim = frames[ptr];
            frames[ptr] = page;
            ptr = (ptr + 1) % numFrames;
            trace.push(`${page}(F${faults} thay ${victim}: [${frames.join(",")}])`);
          }
        }
      });
    } else if (algo === "LRU") {
      const lastUsed = {};
      seq.forEach((page, step) => {
        if (frames.includes(page)) {
          lastUsed[page] = step;
          trace.push(`${page}(Hit)`);
        } else {
          faults++;
          if (frames.length < numFrames) {
            frames.push(page);
            lastUsed[page] = step;
            trace.push(`${page}(F${faults}: [${frames.join(",")}])`);
          } else {
            let victimIdx = 0;
            for (let i = 1; i < frames.length; i++) {
              if (lastUsed[frames[i]] < lastUsed[frames[victimIdx]]) victimIdx = i;
            }
            const victim = frames[victimIdx];
            frames[victimIdx] = page;
            lastUsed[page] = step;
            trace.push(`${page}(F${faults} thay ${victim}: [${frames.join(",")}])`);
          }
        }
      });
    } else {
      // Optimal
      seq.forEach((page, step) => {
        if (frames.includes(page)) {
          trace.push(`${page}(Hit)`);
        } else {
          faults++;
          if (frames.length < numFrames) {
            frames.push(page);
            trace.push(`${page}(F${faults}: [${frames.join(",")}])`);
          } else {
            let victimIdx = 0;
            let farthest = -1;
            for (let i = 0; i < frames.length; i++) {
              const nextUse = seq.indexOf(frames[i], step + 1);
              const dist = nextUse === -1 ? Infinity : nextUse;
              if (dist > farthest) {
                farthest = dist;
                victimIdx = i;
              }
            }
            const victim = frames[victimIdx];
            frames[victimIdx] = page;
            trace.push(`${page}(F${faults} thay ${victim}: [${frames.join(",")}])`);
          }
        }
      });
    }

    const question =
      `Một bộ nhớ vật lý có ${numFrames} khung trang (ban đầu rỗng). ` +
      `Sử dụng thuật toán thay thế trang ${algo} cho chuỗi tham chiếu trang: ${seq.join(", ")}. ` +
      `Hỏi có tổng cộng bao nhiêu lần xảy ra lỗi trang (page fault)?`;

    const explanation =
      `Mô phỏng ${algo} (${numFrames} khung trang): ${trace.join(" → ")}. Tổng số lỗi trang = ${faults}.`;

    const distractors = makeNumericDistractors(
      faults,
      "lỗi trang",
      [faults - 1, faults + 1, faults - 2, faults + 2],
      1
    );

    return buildQuestion({
      chapter: CHAPTERS.MEM,
      question,
      correctText: `${faults} lỗi trang`,
      distractors,
      explanation,
    });
  }

  function genSecondChance() {
    const count = pick([6, 7, 8]);
    const pages = "ABCDEFGH".slice(0, count).split("");
    // Đảm bảo ít nhất 1 bit 0 và ít nhất 1 bit 1 đứng đầu để phải chạy cơ hội thứ 2
    const firstZeroIdx = randInt(1, Math.min(4, count - 1));
    const bits = pages.map((_, idx) => {
      if (idx < firstZeroIdx) return 1;
      if (idx === firstZeroIdx) return 0;
      return randInt(0, 1);
    });
    const victim = pages[firstZeroIdx];

    const question =
      `Giả sử các trang nhớ được nạp lần lượt vào bộ nhớ theo thứ tự ${pages.join("")}, ` +
      `với chuỗi bit tham chiếu R tương ứng từ ${pages[0]} đến ${pages[count - 1]} là: ${bits.join("")}. ` +
      `Trang nào sẽ được chọn thay thế đầu tiên nếu sử dụng thuật toán Second Chance (Clock)?`;

    const skipped = pages.slice(0, firstZeroIdx).join(", ");
    const explanation =
      `Duyệt từ đầu hàng đợi: các trang ${skipped} có R = 1 nên được đặt lại R = 0 và đẩy xuống cuối hàng đợi. ` +
      `Gặp trang ${victim} có R = 0 đầu tiên ⇒ chọn thay thế trang ${victim}.`;

    const otherPages = fisherYates(pages.filter((p) => p !== victim)).slice(0, 3);
    return buildQuestion({
      chapter: CHAPTERS.MEM,
      question,
      correctText: `Trang ${victim}`,
      distractors: otherPages.map((p) => `Trang ${p}`),
      explanation,
    });
  }

  function genNruTable() {
    // 4 lớp NRU: 0=(0,0), 1=(0,1), 2=(1,0), 3=(1,1)
    const classPairs = [
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
    ];
    const winnerClass = pick([0, 1, 2]);
    const winnerPage = randInt(0, 3);
    const higherClasses = [0, 1, 2, 3].filter((c) => c > winnerClass);

    const rows = [];
    const pageInfo = [];
    for (let p = 0; p < 4; p++) {
      const cls = p === winnerPage ? winnerClass : pick(higherClasses);
      const [r, m] = classPairs[cls];
      const loaded = randInt(100, 240);
      const lastRef = loaded + randInt(15, 90);
      rows.push([String(p), String(loaded), String(lastRef), String(r), String(m)]);
      pageInfo.push({ p, r, m, cls });
    }

    const table = {
      headers: ["Page", "Loaded", "Last Ref.", "R", "M"],
      rows,
    };

    const question =
      `Cho 4 trang nhớ (0–3) với thời điểm nạp (Loaded), lần tham chiếu gần nhất (Last Ref.) và các bit R, M như bảng sau. ` +
      `Trang nào sẽ bị chọn thay thế theo thuật toán NRU (Not Recently Used)?`;

    const win = pageInfo[winnerPage];
    const summary = pageInfo.map((x) => `Trang ${x.p}: (R=${x.r}, M=${x.m}) → Lớp ${x.cls}`).join("; ");
    const explanation =
      `NRU phân 4 lớp ưu tiên thay từ thấp đến cao: Lớp 0 (0,0) < Lớp 1 (0,1) < Lớp 2 (1,0) < Lớp 3 (1,1). ` +
      `${summary}. Duy nhất Trang ${win.p} nằm ở lớp thấp nhất (Lớp ${win.cls}) nên bị chọn thay thế.`;

    const distractors = [0, 1, 2, 3].filter((p) => p !== winnerPage).map((p) => `Trang ${p}`);
    return buildQuestion({
      chapter: CHAPTERS.MEM,
      question,
      table,
      correctText: `Trang ${winnerPage}`,
      distractors,
      explanation,
    });
  }

  // =========================================================================
  // 4. VÀO/RA & ĐĨA (3 DẠNG)
  // =========================================================================
  function genDiskScheduling() {
    const algo = pick(["FCFS", "SSF", "SCAN", "C-SCAN", "Elevator"]);
    const maxCyl = pick([199, 299]);
    const head = randInt(Math.floor(maxCyl * 0.25), Math.floor(maxCyl * 0.72));

    // Sinh 6 yêu cầu duy nhất, có cả bên trái (< head) và bên phải (> head)
    const reqSet = new Set();
    while (reqSet.size < 3) {
      const v = randInt(5, head - 5);
      if (v !== head) reqSet.add(v);
    }
    while (reqSet.size < 6) {
      const v = randInt(head + 5, maxCyl - 5);
      if (v !== head) reqSet.add(v);
    }
    const reqs = fisherYates(Array.from(reqSet));
    const dirUp = Math.random() < 0.5;
    const dirDesc = dirUp
      ? `tăng dần (về phía cylinder ${maxCyl})`
      : "giảm dần (về phía cylinder 0)";

    function calcDistance(order) {
      let dist = 0;
      for (let i = 1; i < order.length; i++) {
        dist += Math.abs(order[i] - order[i - 1]);
      }
      return dist;
    }

    function runScan(up, hitBoundary) {
      const left = reqs.filter((x) => x < head).sort((a, b) => b - a);
      const right = reqs.filter((x) => x > head).sort((a, b) => a - b);
      if (up) {
        const order = [head, ...right];
        if (left.length > 0) {
          if (hitBoundary && right[right.length - 1] !== maxCyl) order.push(maxCyl);
          order.push(...left);
        }
        return order;
      } else {
        const order = [head, ...left];
        if (right.length > 0) {
          if (hitBoundary && left[left.length - 1] !== 0) order.push(0);
          order.push(...right);
        }
        return order;
      }
    }

    function runCScan(up) {
      const leftAsc = reqs.filter((x) => x < head).sort((a, b) => a - b);
      const rightAsc = reqs.filter((x) => x > head).sort((a, b) => a - b);
      if (up) {
        const order = [head, ...rightAsc];
        if (leftAsc.length > 0) {
          order.push(maxCyl, 0, ...leftAsc);
        }
        return order;
      } else {
        const leftDesc = leftAsc.slice().reverse();
        const rightDesc = rightAsc.slice().reverse();
        const order = [head, ...leftDesc];
        if (rightDesc.length > 0) {
          order.push(0, maxCyl, ...rightDesc);
        }
        return order;
      }
    }

    function runSSF() {
      const rem = reqs.slice();
      const order = [head];
      let cur = head;
      while (rem.length > 0) {
        rem.sort((a, b) => Math.abs(a - cur) - Math.abs(b - cur) || a - b);
        cur = rem.shift();
        order.push(cur);
      }
      return order;
    }

    let order;
    let oppDist;
    let algoPrompt;

    if (algo === "FCFS") {
      order = [head, ...reqs];
      oppDist = calcDistance(runSSF());
      algoPrompt = "FCFS (First-Come, First-Served)";
    } else if (algo === "SSF") {
      order = runSSF();
      oppDist = calcDistance([head, ...reqs]);
      algoPrompt = "SSF / SSTF (Shortest Seek First)";
    } else if (algo === "SCAN") {
      order = runScan(dirUp, true);
      oppDist = calcDistance(runScan(!dirUp, true));
      algoPrompt = `SCAN (đầu đọc đang đi theo chiều ${dirDesc}, chạm biên trước khi quay đầu)`;
    } else if (algo === "Elevator") {
      order = runScan(dirUp, false);
      oppDist = calcDistance(runScan(!dirUp, false));
      algoPrompt = `Elevator / LOOK (đầu đọc đang đi theo chiều ${dirDesc}, đảo chiều tại yêu cầu ngoài cùng)`;
    } else {
      order = runCScan(dirUp);
      oppDist = calcDistance(runCScan(!dirUp));
      algoPrompt = `C-SCAN (đầu đọc đang đi theo chiều ${dirDesc}, chạm biên rồi vòng về đầu bên kia tính cả khoảng nhảy biên)`;
    }

    const totalDist = calcDistance(order);
    const question =
      `Một ổ đĩa có các cylinder đánh số từ 0 đến ${maxCyl}. Đầu đọc/ghi hiện đang ở cylinder ${head} ` +
      `và hàng đợi có các yêu cầu tại các cylinder: ${reqs.join(", ")}. ` +
      `Tính tổng khoảng cách di chuyển của đầu từ theo thuật toán ${algoPrompt}:`;

    const explanation =
      `Thứ tự phục vụ: ${order.join(" → ")}. ` +
      `Tổng khoảng cách = ${order.slice(1).map((v, i) => `|${v}−${order[i]}|`).join(" + ")} = ${totalDist} cylinders.`;

    const distractors = makeNumericDistractors(
      totalDist,
      "cylinders",
      [oppDist, calcDistance(runScan(dirUp, !true)), calcDistance([head, ...reqs]), totalDist + 20, Math.max(10, totalDist - 20)],
      1
    );

    return buildQuestion({
      chapter: CHAPTERS.IO,
      question,
      correctText: `${totalDist} cylinders`,
      distractors,
      explanation,
    });
  }

  function genHddCapacity() {
    const mode = pick(["chs", "headsSectors"]);
    if (mode === "chs") {
      const cyl = pick([4096, 8192, 16384, 32768, 65536]);
      const heads = pick([8, 16, 32]);
      const spt = pick([32, 63, 64]);
      const totalBytes = cyl * heads * spt * 512;
      const gb = totalBytes / (1024 ** 3);
      const useMB = gb < 1;
      const val = useMB ? totalBytes / (1024 ** 2) : gb;
      const unit = useMB ? "MB" : "GB";

      const question =
        `Một đĩa cứng có thông số hình học: ${cyl} cylinders, ${heads} heads, ${spt} sectors/track và kích thước chuẩn 512 bytes/sector. ` +
        `Tính dung lượng của đĩa theo chuẩn nhị phân (1 GB = 2^30 bytes, 1 MB = 2^20 bytes):`;

      const explanation =
        `Dung lượng = ${cyl} × ${heads} × ${spt} × 512 bytes = ${totalBytes.toLocaleString("en-US")} bytes. ` +
        `Chia cho ${useMB ? "2^20 (1 MB)" : "2^30 (1 GB)"} = ${fmtNum(val)} ${unit}.`;

      const distractors = makeNumericDistractors(val, unit, [val * 2, val / 2, val * 4, val / 4], 0.25);
      return buildQuestion({
        chapter: CHAPTERS.IO,
        question,
        correctText: `${fmtNum(val)} ${unit}`,
        distractors,
        explanation,
      });
    }

    // heads * sectors/side * 512
    const heads = pick([8, 16, 32]);
    const sectorsPerSide = pick([16384, 32768, 65536]);
    const totalBytes = heads * sectorsPerSide * 512;
    const mb = totalBytes / (1024 ** 2);
    const useGB = mb >= 1024;
    const val = useGB ? mb / 1024 : mb;
    const unit = useGB ? "GB" : "MB";

    const question =
      `Giả sử một ổ đĩa cứng có ${heads} heads (mặt đĩa), mỗi mặt có ${sectorsPerSide} sectors/side và mỗi sector mặc định chứa 512 bytes. ` +
      `Dung lượng của đĩa cứng này là bao nhiêu (tính theo chuẩn nhị phân)?`;

    const explanation =
      `Dung lượng = ${heads} × ${sectorsPerSide} × 512 bytes = ${totalBytes.toLocaleString("en-US")} bytes = ${fmtNum(val)} ${unit}.`;

    const distractors = makeNumericDistractors(val, unit, [val * 2, val / 2, val * 4, val / 4], 0.5);
    return buildQuestion({
      chapter: CHAPTERS.IO,
      question,
      correctText: `${fmtNum(val)} ${unit}`,
      distractors,
      explanation,
    });
  }

  function genCylinderSkew() {
    const sectorPassUs = pick([15, 20, 25, 30, 40]);
    const skew = pick([16, 20, 24, 25, 30, 32, 36, 40, 45, 50]);
    const seekUs = sectorPassUs * skew;
    const rpm = pick([7200, 10000, 15000]);
    const spt = pick([200, 250, 300, 400]);

    const question =
      `Cần thiết lập độ lệch rãnh (cylinder skew) bằng bao nhiêu sector cho một ổ đĩa HDD ${rpm.toLocaleString("en-US")}-RPM (${spt} sectors/track), ` +
      `biết thời gian di chuyển đầu đọc sang rãnh kế tiếp (track-to-track seek time) là ${seekUs} micro giây và cứ sau ${sectorPassUs} micro giây lại có một sector mới quay qua dưới đầu từ?`;

    const explanation =
      `Trong khoảng thời gian track-to-track seek (${seekUs} µs), số sector kịp quay qua dưới đầu đọc = ${seekUs} / ${sectorPassUs} = ${skew} sectors ⇒ cylinder skew = ${skew} sectors.`;

    const distractors = makeNumericDistractors(
      skew,
      "sectors",
      [skew - 4, skew + 4, skew / 2, skew * 2, skew + 10],
      2
    );

    return buildQuestion({
      chapter: CHAPTERS.IO,
      question,
      correctText: `${skew} sectors`,
      distractors,
      explanation,
    });
  }

  // =========================================================================
  // 5. HỆ THỐNG FILE (3 DẠNG)
  // =========================================================================
  function genFat32Capacity() {
    const blockKB = pick([2, 4, 8, 16]);
    const expBlock = Math.round(Math.log2(blockKB)) + 10; // 11..14
    // Theo chuẩn bài giảng: FAT32 có 2^32 entry => 2^32 * blockBytes = 2^(32 + expBlock) bytes = 2^(expBlock - 8) TB
    const tb = 1 << (expBlock - 8); // 8, 16, 32, 64 TB

    const question =
      `Một hệ điều hành sử dụng bảng FAT32 (quy ước chuẩn bài giảng có 2^32 mục địa chỉ block) để quản lý các file trên đĩa. ` +
      `Nếu kích thước mỗi block là ${blockKB} KB, dung lượng đĩa tối đa có thể quản lý lên đến bao nhiêu?`;

    const explanation =
      `Kích thước 1 block = ${blockKB} KB = 2^${expBlock} bytes. ` +
      `Dung lượng tối đa = 2^32 × 2^${expBlock} = 2^${32 + expBlock} bytes = ${tb} TB (vì 1 TB = 2^40 bytes).`;

    const candTBs = [4, 8, 16, 32, 64, 128].filter((x) => x !== tb);
    const distractors = fisherYates(candTBs).slice(0, 3).map((x) => `${x} TB`);

    return buildQuestion({
      chapter: CHAPTERS.FS,
      question,
      correctText: `${tb} TB`,
      distractors,
      explanation,
    });
  }

  function genBitmapFirstFit() {
    const totalBits = pick([16, 20]);
    const sizeA = randInt(3, 5);
    const sizeB = randInt(3, 5);
    const forceSkip = Math.random() < 0.65;
    const maxAfterB = totalBits - (1 + sizeA + sizeB);
    const sizeC = forceSkip && maxAfterB >= sizeA + 1
      ? randInt(sizeA + 1, Math.min(sizeA + 3, maxAfterB))
      : randInt(2, sizeA);
    const deleteB = Math.random() < 0.7;

    const bits = new Array(totalBits).fill(0);
    bits[0] = 1; // block 0 cho root

    function firstFitAlloc(bitmap, len) {
      let run = 0;
      for (let i = 0; i < bitmap.length; i++) {
        if (bitmap[i] === 0) {
          run++;
          if (run === len) {
            const start = i - len + 1;
            for (let j = start; j <= i; j++) bitmap[j] = 1;
            return [start, i];
          }
        } else {
          run = 0;
        }
      }
      return null;
    }

    function freeRange(bitmap, range) {
      if (!range) return;
      for (let j = range[0]; j <= range[1]; j++) bitmap[j] = 0;
    }

    function fmtBits(arr) {
      const s = arr.join("");
      return s.match(/.{1,4}/g).join(" ");
    }

    const rA = firstFitAlloc(bits, sizeA);
    const rB = firstFitAlloc(bits, sizeB);
    freeRange(bits, rA);
    const rC = firstFitAlloc(bits, sizeC);
    if (deleteB) freeRange(bits, rB);

    const correctText = fmtBits(bits);

    // Tạo 3 đáp án nhiễu có tính học thuật cao
    const d1 = bits.slice();
    // Nhiễu 1: quên xóa file B (hoặc nếu không xóa B thì đánh nhầm rA thành 1)
    if (deleteB) {
      for (let j = rB[0]; j <= rB[1]; j++) d1[j] = 1;
    } else {
      for (let j = rA[0]; j <= rA[1]; j++) d1[j] = 1;
    }

    const d2 = bits.slice();
    // Nhiễu 2: quên bit 0 cho root
    d2[0] = 0;

    const d3 = new Array(totalBits).fill(0);
    d3[0] = 1;
    // Nhiễu 3: đặt C vào ngay vị trí đầu tiên bất chấp thiếu/thừa 1 block
    for (let j = 1; j <= Math.min(totalBits - 1, sizeC); j++) d3[j] = 1;

    const d4 = bits.slice();
    d4[totalBits - 1] = d4[totalBits - 1] ? 0 : 1;

    const opsDesc =
      `Ghi file A (${sizeA} block); Ghi file B (${sizeB} block); Xóa file A; Ghi file C (${sizeC} block)` +
      (deleteB ? "; Xóa file B" : "");

    const initStr = fmtBits([1, ...new Array(totalBits - 1).fill(0)]);
    const question =
      `Một phân vùng đĩa gồm ${totalBits} block (đánh số 0..${totalBits - 1}) sau khi định dạng có bitmap ban đầu: ${initStr} (block 0 dùng cho thư mục gốc). ` +
      `Hệ thống dùng cấp phát liên tục theo chiến lược First-Fit (tìm vùng trống liên tiếp đầu tiên đủ lớn). ` +
      `Thực hiện lần lượt: ${opsDesc}. Hỏi trạng thái bitmap cuối cùng là gì?`;

    const explanation =
      `Ban đầu bit 0 = 1. Ghi A(${sizeA}) → bit ${rA[0]}..${rA[1]}=1; Ghi B(${sizeB}) → bit ${rB[0]}..${rB[1]}=1; ` +
      `Xóa A → trống bit ${rA[0]}..${rA[1]} (${sizeA} block); Ghi C(${sizeC}) theo First-Fit → vào bit ${rC[0]}..${rC[1]}=1` +
      (deleteB ? `; Xóa B → giải phóng bit ${rB[0]}..${rB[1]}=0` : "") +
      ` ⇒ Bitmap cuối: ${correctText}.`;

    return buildQuestion({
      chapter: CHAPTERS.FS,
      question,
      correctText,
      distractors: [fmtBits(d1), fmtBits(d2), fmtBits(d3), fmtBits(d4)],
      explanation,
    });
  }

  function genUnixPermissions() {
    const dir = pick(["octToSym", "symToOct"]);
    const u = pick([4, 5, 6, 7]);
    const g = pick([0, 4, 5, 6, 7]);
    const o = pick([0, 1, 4, 5, 6]);
    const oct = `${u}${g}${o}`;

    function digitToRwx(d) {
      return `${d & 4 ? "r" : "-"}${d & 2 ? "w" : "-"}${d & 1 ? "x" : "-"}`;
    }

    const sym = digitToRwx(u) + digitToRwx(g) + digitToRwx(o);

    if (dir === "octToSym") {
      const question =
        `Trong hệ điều hành UNIX/Linux, lệnh chmod ${oct} áp dụng bộ 9 bit phân quyền (Owner / Group / Others) nào sau đây?`;
      const explanation =
        `Đổi từng chữ số bát phân sang nhị phân 3 bit (r=4, w=2, x=1): ` +
        `Owner ${u} = ${u.toString(2).padStart(3, "0")} (${digitToRwx(u)}), ` +
        `Group ${g} = ${g.toString(2).padStart(3, "0")} (${digitToRwx(g)}), ` +
        `Others ${o} = ${o.toString(2).padStart(3, "0")} (${digitToRwx(o)}) ⇒ ${sym}.`;

      const d1 = digitToRwx(u) + digitToRwx((g + 1) % 8) + digitToRwx(o);
      const d2 = digitToRwx(u) + digitToRwx(g) + digitToRwx((o + 2) % 8);
      const d3 = digitToRwx(Math.max(0, u - 1)) + digitToRwx(g) + digitToRwx(o);
      const d4 = digitToRwx(g) + digitToRwx(u) + digitToRwx(o);

      return buildQuestion({
        chapter: CHAPTERS.FS,
        question,
        correctText: sym,
        distractors: [d1, d2, d3, d4],
        explanation,
      });
    }

    const question =
      `Trong hệ điều hành UNIX/Linux, chuỗi phân quyền "${sym}" tương ứng với giá trị hệ bát phân (octal) nào sau đây?`;
    const explanation =
      `Tách 9 ký tự thành 3 nhóm (r=4, w=2, x=1): ` +
      `${digitToRwx(u)} = ${u}, ${digitToRwx(g)} = ${g}, ${digitToRwx(o)} = ${o} ⇒ Chế độ bát phân là ${oct}.`;

    const distractors = [
      `${u}${(g + 1) % 8}${o}`,
      `${u}${g}${(o + 2) % 8}`,
      `${Math.max(0, u - 1)}${g}${o}`,
      `${u}${o}${g}`,
      `${u}${Math.min(7, g + 2)}${o}`,
    ];

    return buildQuestion({
      chapter: CHAPTERS.FS,
      question,
      correctText: oct,
      distractors,
      explanation,
    });
  }

  // ===== REGISTRY THEO 5 NHÓM CHƯƠNG =====
  const GENERATORS_BY_CHAPTER = {
    [CHAPTERS.CH2]: [genCpuScheduling],
    [CHAPTERS.SYNC]: [genSemaphoreSim, genDeadlockResourceMin],
    [CHAPTERS.MEM]: [genPagingBits, genHexTwoLevelSplit, genPageReplacement, genSecondChance, genNruTable],
    [CHAPTERS.IO]: [genDiskScheduling, genHddCapacity, genCylinderSkew],
    [CHAPTERS.FS]: [genFat32Capacity, genBitmapFirstFit, genUnixPermissions],
  };

  function generateForChapter(chapterName, count) {
    const fns = GENERATORS_BY_CHAPTER[chapterName];
    if (!fns || !Number.isFinite(count) || count <= 0) return [];
    const results = [];
    const usedQuestions = new Set();
    const order = fisherYates(fns);

    for (let i = 0; i < count; i++) {
      let item = null;
      // Round-robin qua các dạng bài để đề đa dạng dạng toán, tránh lặp câu y hệt
      const primaryFn = order[i % order.length];
      for (let attempt = 0; attempt < 12; attempt++) {
        const fn = attempt < 6 ? primaryFn : pick(fns);
        const candidate = fn();
        const sig = candidate.question.toLowerCase();
        if (!usedQuestions.has(sig) || attempt === 11) {
          usedQuestions.add(sig);
          item = candidate;
          break;
        }
      }
      if (item) results.push(item);
    }
    return results;
  }

  function generateByChapterQuota(quotaMap) {
    if (!quotaMap || typeof quotaMap !== "object") return [];
    const all = [];
    for (const [chapterName, qty] of Object.entries(quotaMap)) {
      const n = Number(qty) || 0;
      if (n <= 0) continue;
      all.push(...generateForChapter(chapterName, n));
    }
    const shuffled = fisherYates(all);
    shuffled.forEach((q, idx) => {
      q.id = `gen_${idx + 1}`;
    });
    return shuffled;
  }

  const api = {
    CHAPTERS,
    generateForChapter,
    generateByChapterQuota,
  };

  if (typeof window !== "undefined") {
    window.NLHDHGenerator = api;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();
