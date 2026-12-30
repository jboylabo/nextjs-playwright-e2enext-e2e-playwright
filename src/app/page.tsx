"use client";

import { useRef, useState } from "react";

const DIVISIONS: Record<string, string[]> = {
  営業本部: ["第一営業課", "第二営業課", "海外営業課"],
  開発本部: ["プラットフォーム課", "プロダクト課", "品質保証課"],
  管理本部: ["人事課", "経理課", "総務課"],
};

const PREFECTURES = [
  "北海道", "青森県", "岩手県", "宮城県", "秋田県", "山形県", "福島県", "茨城県", "栃木県", "群馬県",
  "埼玉県", "千葉県", "東京都", "神奈川県", "新潟県", "富山県", "石川県", "福井県", "山梨県", "長野県",
  "岐阜県", "静岡県", "愛知県", "三重県", "滋賀県", "京都府", "大阪府", "兵庫県", "奈良県", "和歌山県",
  "鳥取県", "島根県", "岡山県", "広島県", "山口県", "徳島県", "香川県", "愛媛県", "高知県", "福岡県",
  "佐賀県", "長崎県", "熊本県", "大分県", "宮崎県", "鹿児島県", "沖縄県",
];

const COUNTRIES = ["アメリカ", "イギリス", "シンガポール", "台湾", "ドイツ", "ベトナム"];
const PURPOSES = ["商談", "研修", "展示会", "現地調査", "その他"];
const CATEGORIES = ["交通費", "宿泊費", "日当", "会議費", "通信費", "その他"];
const TRANSPORTS = [
  { value: "shinkansen", label: "新幹線" },
  { value: "air", label: "飛行機" },
  { value: "car", label: "社用車" },
  { value: "other", label: "その他" },
];
const SEAT_CLASSES = ["エコノミー", "プレミアムエコノミー", "ビジネス"];
const APPROVERS = [
  { name: "青木 沙織", dept: "営業本部" },
  { name: "石田 健太郎", dept: "営業本部" },
  { name: "上野 真理子", dept: "開発本部" },
  { name: "大西 浩", dept: "開発本部" },
  { name: "加藤 美咲", dept: "管理本部" },
  { name: "木村 大輔", dept: "管理本部" },
  { name: "佐々木 恵", dept: "経営企画室" },
  { name: "高橋 誠", dept: "経営企画室" },
];
const PRIORITIES = ["低", "やや低", "通常", "やや高", "至急"];
const RATE_PER_KM = 25;
const MAX_FILES = 5;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const DRAFT_KEY = "travel-expense-draft";

type Line = {
  id: number;
  date: string;
  category: string;
  note: string;
  amount: string;
  receipt: boolean;
};

type Form = {
  name: string;
  kana: string;
  employeeId: string;
  division: string;
  section: string;
  email: string;
  phone: string;
  tripType: string;
  prefecture: string;
  destination: string;
  country: string;
  passport: string;
  insurance: boolean;
  startDate: string;
  endDate: string;
  purposes: string[];
  purposeOther: string;
  report: string;
  transport: string;
  seatClass: string;
  distance: string;
  lines: Line[];
  nextLineId: number;
  noReceiptReason: string;
  advance: boolean;
  advanceAmount: string;
  approver: string;
  projectCodes: string[];
  payment: string;
  priority: number;
  agree: boolean;
};

type StrKey = { [K in keyof Form]: Form[K] extends string ? K : never }[keyof Form];
type Step = "edit" | "confirm" | "sending" | "done";

const emptyLine = (id: number): Line => ({ id, date: "", category: "", note: "", amount: "", receipt: true });

const INITIAL: Form = {
  name: "", kana: "", employeeId: "", division: "", section: "", email: "", phone: "",
  tripType: "domestic", prefecture: "", destination: "", country: "", passport: "", insurance: false,
  startDate: "", endDate: "", purposes: [], purposeOther: "", report: "",
  transport: "", seatClass: "", distance: "",
  lines: [emptyLine(1)], nextLineId: 2, noReceiptReason: "", advance: false, advanceAmount: "",
  approver: "", projectCodes: [], payment: "bank", priority: 3, agree: false,
};

const SECTIONS = [
  { id: "applicant", no: "一", title: "申請者" },
  { id: "trip", no: "二", title: "出張内容" },
  { id: "transport", no: "三", title: "交通手段" },
  { id: "expenses", no: "四", title: "経費明細" },
  { id: "approval", no: "五", title: "承認・添付" },
];

const SECTION_FIELDS: Record<string, string[]> = {
  applicant: ["name", "kana", "employeeId", "division", "section", "email", "phone"],
  trip: ["prefecture", "destination", "country", "passport", "startDate", "endDate", "purposes", "purposeOther", "report"],
  transport: ["transport", "seatClass", "distance"],
  expenses: ["noReceiptReason", "advanceAmount"],
  approval: ["approver", "agree"],
};

const sectionOf = (field: string) =>
  field.startsWith("line-")
    ? "expenses"
    : Object.keys(SECTION_FIELDS).find((s) => SECTION_FIELDS[s].includes(field));

const num = (s: string) => (/^\d+$/.test(s) ? Number(s) : 0);
const yen = (n: number) => `¥${n.toLocaleString("ja-JP")}`;
const slash = (d: string) => d.replaceAll("-", "/");
const nightsBetween = (a: string, b: string) =>
  a && b && b >= a ? Math.round((Date.parse(b) - Date.parse(a)) / 86400000) : null;

function totals(f: Form) {
  const lines = f.lines.reduce((sum, l) => sum + num(l.amount), 0);
  const mileage = f.transport === "car" ? num(f.distance) * RATE_PER_KM : 0;
  const advance = f.advance ? num(f.advanceAmount) : 0;
  return { lines, mileage, total: lines + mileage, advance, settle: lines + mileage - advance };
}

function validate(f: Form) {
  const e: Record<string, string> = {};
  if (!f.name.trim()) e.name = "氏名を入力してください";
  if (!f.kana.trim()) e.kana = "フリガナを入力してください";
  else if (!/^[ァ-ヶー 　]+$/.test(f.kana)) e.kana = "フリガナは全角カタカナで入力してください";
  if (!/^E\d{5}$/.test(f.employeeId)) e.employeeId = "社員番号は「E」＋数字5桁で入力してください";
  if (!f.division) e.division = "本部を選択してください";
  if (!f.section) e.section = "課を選択してください";
  if (!f.email.trim()) e.email = "メールアドレスを入力してください";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) e.email = "メールアドレスの形式が正しくありません";
  if (f.phone && !/^[\d-]{10,13}$/.test(f.phone)) e.phone = "電話番号は数字とハイフンで入力してください";

  if (f.tripType === "domestic") {
    if (!f.prefecture) e.prefecture = "都道府県を選択してください";
    if (!f.destination.trim()) e.destination = "訪問先を入力してください";
  } else {
    if (!f.country) e.country = "渡航先の国を選択してください";
    if (!/^[A-Z]{2}\d{7}$/.test(f.passport)) e.passport = "旅券番号は英大文字2桁＋数字7桁で入力してください";
  }
  if (!f.startDate) e.startDate = "出発日を入力してください";
  if (!f.endDate) e.endDate = "帰着日を入力してください";
  else if (f.startDate && f.endDate < f.startDate) e.endDate = "帰着日は出発日以降の日付にしてください";
  if (f.purposes.length === 0) e.purposes = "出張目的を1つ以上選択してください";
  if (f.purposes.includes("その他") && !f.purposeOther.trim()) e.purposeOther = "その他の目的を入力してください";
  if (f.report.trim().length < 20) e.report = "出張報告は20文字以上で入力してください";
  else if (f.report.length > 400) e.report = "出張報告は400文字以内で入力してください";

  if (!f.transport) e.transport = "主な交通手段を選択してください";
  if (f.transport === "air" && !f.seatClass) e.seatClass = "座席クラスを選択してください";
  if (f.transport === "car" && num(f.distance) <= 0) e.distance = "走行距離を1km以上で入力してください";

  f.lines.forEach((l, i) => {
    const row = `明細${i + 1}行目`;
    if (!l.date) e[`line-${l.id}-date`] = `${row}：日付を入力してください`;
    else if (f.startDate && f.endDate && (l.date < f.startDate || l.date > f.endDate))
      e[`line-${l.id}-date`] = `${row}：出張期間外の日付です`;
    if (!l.category) e[`line-${l.id}-category`] = `${row}：費目を選択してください`;
    if (l.category === "その他" && !l.note.trim()) e[`line-${l.id}-note`] = `${row}：費目が「その他」の場合は内容を入力してください`;
    if (num(l.amount) <= 0) e[`line-${l.id}-amount`] = `${row}：金額を1円以上の整数で入力してください`;
  });
  if (f.lines.some((l) => !l.receipt) && !f.noReceiptReason.trim())
    e.noReceiptReason = "領収書がない明細の理由を入力してください";
  if (f.advance && num(f.advanceAmount) <= 0) e.advanceAmount = "仮払金額を1円以上で入力してください";

  if (!APPROVERS.some((a) => a.name === f.approver)) e.approver = "承認者を候補から選択してください";
  if (!f.agree) e.agree = "旅費規程への同意が必要です";
  return e;
}

function receiptNo(payload: string) {
  let h = 0;
  for (const c of payload) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `TR-${String(h % 1000000).padStart(6, "0")}`;
}

const focusLater = (id: string) =>
  requestAnimationFrame(() => document.getElementById(id)?.focus());

const control =
  "w-full border border-rule bg-sheet px-3 py-2 text-[0.95rem] text-ink placeholder:text-ink-soft/50 focus-visible:border-ink aria-[invalid=true]:border-shu aria-[invalid=true]:bg-shu-wash disabled:bg-paper disabled:text-ink-soft/60";
const labelText = "mb-1.5 flex items-baseline gap-2 text-[0.82rem] font-medium tracking-wide text-ink";
const chip =
  "cursor-pointer border border-rule bg-sheet px-4 py-2 text-[0.92rem] transition-colors hover:border-ink has-checked:border-ink has-checked:bg-ink has-checked:text-sheet has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-shu";
const ghostButton =
  "border border-rule px-4 py-2 text-[0.88rem] font-medium text-ink transition-colors hover:border-ink hover:bg-paper";

function Required() {
  return <span className="text-[0.7rem] font-bold text-shu">必須</span>;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={`${id}-error`} data-testid={`${id}-error`} className="mt-1.5 text-[0.8rem] font-medium text-shu">
      {message}
    </p>
  );
}

function SectionHeading({ no, title, note }: { no: string; title: string; note?: string }) {
  return (
    <header className="mb-6 flex items-baseline gap-4 border-b border-ink pb-2">
      <span className="font-display text-[1.6rem] leading-none text-shu">{no}</span>
      <h2 className="font-display text-[1.35rem] font-bold tracking-[0.12em]">{title}</h2>
      {note && <p className="ml-auto text-[0.78rem] text-ink-soft">{note}</p>}
    </header>
  );
}

function ApproverCombobox({
  value,
  invalid,
  onChange,
}: {
  value: string;
  invalid: boolean;
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const query = value.trim();
  const matches = APPROVERS.filter((a) => `${a.name}${a.dept}`.includes(query));
  const pick = (name: string) => {
    onChange(name);
    setOpen(false);
  };

  return (
    <div className="relative">
      <input
        id="approver"
        data-testid="approver"
        role="combobox"
        aria-expanded={open}
        aria-controls="approver-listbox"
        aria-autocomplete="list"
        aria-activedescendant={open && matches[active] ? `approver-option-${active}` : undefined}
        aria-invalid={invalid}
        aria-describedby={invalid ? "approver-error" : undefined}
        autoComplete="off"
        placeholder="氏名または部署で検索"
        className={control}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
            setActive((i) => Math.min(i + 1, matches.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((i) => Math.max(i - 1, 0));
          } else if (e.key === "Enter" && open && matches[active]) {
            e.preventDefault();
            pick(matches[active].name);
          } else if (e.key === "Escape") setOpen(false);
        }}
      />
      {open && (
        <ul
          id="approver-listbox"
          role="listbox"
          aria-label="承認者の候補"
          className="absolute z-10 mt-1 max-h-60 w-full overflow-auto border border-ink bg-sheet shadow-[4px_4px_0_0_var(--color-rule)]"
        >
          {matches.length === 0 && (
            <li className="px-3 py-2 text-[0.85rem] text-ink-soft">該当する承認者がいません</li>
          )}
          {matches.map((a, i) => (
            <li
              key={a.name}
              id={`approver-option-${i}`}
              role="option"
              aria-selected={i === active}
              className="flex cursor-pointer items-baseline justify-between px-3 py-2 text-[0.92rem] aria-selected:bg-ink aria-selected:text-sheet"
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActive(i)}
              onClick={() => pick(a.name)}
            >
              <span>{a.name}</span>
              <span className="text-[0.75rem] opacity-70">{a.dept}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function Home() {
  const [form, setForm] = useState<Form>(INITIAL);
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState("");
  const [codeDraft, setCodeDraft] = useState("");
  const [codeError, setCodeError] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [step, setStep] = useState<Step>("edit");
  const [notice, setNotice] = useState("");
  const resetDialog = useRef<HTMLDialogElement>(null);

  const allErrors = validate(form);
  const errors = attempted ? allErrors : {};
  const errorList = Object.entries(errors);
  const sum = totals(form);
  const nights = nightsBetween(form.startDate, form.endDate);
  const missingReceipt = form.lines.some((l) => !l.receipt);
  const doneSections = SECTIONS.filter((s) => !Object.keys(allErrors).some((f) => sectionOf(f) === s.id));

  const patch = (p: Partial<Form>) => setForm((f) => ({ ...f, ...p }));
  const bind = (id: string) => ({
    id,
    "data-testid": id,
    "aria-invalid": Boolean(errors[id]),
    "aria-describedby": errors[id] ? `${id}-error` : undefined,
  });
  const text = (key: StrKey) => ({
    ...bind(key),
    name: key,
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      patch({ [key]: e.target.value }),
  });
  const patchLine = (id: number, p: Partial<Line>) =>
    setForm((f) => ({ ...f, lines: f.lines.map((l) => (l.id === id ? { ...l, ...p } : l)) }));
  const addLine = (base?: Line) =>
    setForm((f) => ({
      ...f,
      lines: [...f.lines, base ? { ...base, id: f.nextLineId } : emptyLine(f.nextLineId)],
      nextLineId: f.nextLineId + 1,
    }));

  const payload = {
    applicant: {
      name: form.name, kana: form.kana, employeeId: form.employeeId,
      division: form.division, section: form.section, email: form.email, phone: form.phone,
    },
    trip: {
      type: form.tripType,
      ...(form.tripType === "domestic"
        ? { prefecture: form.prefecture, destination: form.destination }
        : { country: form.country, passport: form.passport, insurance: form.insurance }),
      startDate: form.startDate, endDate: form.endDate, nights,
      purposes: form.purposes,
      ...(form.purposes.includes("その他") && { purposeOther: form.purposeOther }),
      report: form.report,
    },
    transport: {
      type: form.transport,
      ...(form.transport === "air" && { seatClass: form.seatClass }),
      ...(form.transport === "car" && { distanceKm: num(form.distance) }),
    },
    lines: form.lines.map(({ date, category, note, amount, receipt }) => ({
      date, category, note, amount: num(amount), receipt,
    })),
    ...(missingReceipt && { noReceiptReason: form.noReceiptReason }),
    totals: sum,
    approver: form.approver,
    projectCodes: form.projectCodes,
    payment: form.payment,
    priority: form.priority,
    attachments: files.map((f) => f.name),
  };
  const payloadJson = JSON.stringify(payload, null, 2);

  const addCode = () => {
    const code = codeDraft.trim().toUpperCase();
    if (!code) return;
    if (!/^PJ-\d{4}$/.test(code)) return setCodeError("「PJ-」＋数字4桁で入力してください");
    if (form.projectCodes.includes(code)) return setCodeError("同じコードが登録済みです");
    if (form.projectCodes.length >= 3) return setCodeError("登録できるコードは3件までです");
    patch({ projectCodes: [...form.projectCodes, code] });
    setCodeDraft("");
    setCodeError("");
  };

  const addFiles = (list: FileList | null) => {
    const picked = Array.from(list ?? []);
    const tooBig = picked.find((f) => f.size > MAX_FILE_BYTES);
    const badType = picked.find((f) => !/\.(pdf|png|jpe?g)$/i.test(f.name));
    if (badType) return setFileError(`${badType.name} は添付できない形式です（PDF・PNG・JPEG のみ）`);
    if (tooBig) return setFileError(`${tooBig.name} は5MBを超えています`);
    if (files.length + picked.length > MAX_FILES) return setFileError(`添付できるファイルは${MAX_FILES}件までです`);
    setFiles([...files, ...picked]);
    setFileError("");
  };

  const toConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setAttempted(true);
    setNotice("");
    if (Object.keys(allErrors).length > 0) return focusLater("error-summary");
    setStep("confirm");
    focusLater("step-heading");
  };

  const submit = () => {
    setStep("sending");
    setTimeout(() => {
      setStep("done");
      focusLater("step-heading");
    }, 1200);
  };

  const reset = () => {
    setForm(INITIAL);
    setFiles([]);
    setFileError("");
    setCodeDraft("");
    setCodeError("");
    setAttempted(false);
    setStep("edit");
    setNotice("");
  };

  const saveDraft = () => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(form));
    setNotice("下書きを保存しました");
  };

  const loadDraft = () => {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return setNotice("保存された下書きはありません");
    setForm({ ...INITIAL, ...JSON.parse(raw) });
    setNotice("下書きを復元しました（添付ファイルは復元されません）");
  };

  const transportLabel = TRANSPORTS.find((t) => t.value === form.transport)?.label ?? "";
  const confirmRows: [string, string][] = [
    ["氏名", `${form.name}（${form.kana}）`],
    ["社員番号", form.employeeId],
    ["所属", `${form.division} ${form.section}`],
    ["メールアドレス", form.email],
    ["電話番号", form.phone || "—"],
    ["出張区分", form.tripType === "domestic" ? "国内" : "海外"],
    form.tripType === "domestic"
      ? ["訪問先", `${form.prefecture} ${form.destination}`]
      : ["渡航先", `${form.country}（旅券 ${form.passport}／海外旅行保険 ${form.insurance ? "加入" : "未加入"}）`],
    ["期間", `${slash(form.startDate)} 〜 ${slash(form.endDate)}（${nights === 0 ? "日帰り" : `${nights}泊${(nights ?? 0) + 1}日`}）`],
    ["出張目的", form.purposes.map((p) => (p === "その他" ? `その他（${form.purposeOther}）` : p)).join("、")],
    ["出張報告", form.report],
    [
      "主な交通手段",
      transportLabel +
        (form.transport === "air" ? `（${form.seatClass}）` : "") +
        (form.transport === "car" ? `（${num(form.distance)}km）` : ""),
    ],
    ["承認者", form.approver],
    ["プロジェクトコード", form.projectCodes.join("、") || "—"],
    ["精算方法", form.payment === "bank" ? "給与口座へ振込" : "現金受取"],
    ["優先度", PRIORITIES[form.priority - 1]],
    ["添付ファイル", files.map((f) => f.name).join("、") || "なし"],
  ];

  return (
    <div className="mx-auto w-full max-w-[76rem] px-4 py-8 sm:px-8 lg:py-14">
      <header className="mb-10 flex flex-wrap items-end justify-between gap-6 border-b-[3px] border-double border-ink pb-6">
        <div>
          <p className="mb-2 text-[0.75rem] tracking-[0.3em] text-ink-soft">様式第七号 ／ 経理部提出用</p>
          <h1 className="font-display text-[clamp(2rem,5vw,3.25rem)] font-bold leading-tight tracking-[0.18em]">
            出張旅費精算書
          </h1>
        </div>
        <dl className="grid grid-cols-3 border border-ink text-center text-[0.72rem]" aria-label="押印欄">
          {["申請", "承認", "経理"].map((role, i) => (
            <div key={role} className={i > 0 ? "border-l border-ink" : ""}>
              <dt className="border-b border-ink px-5 py-1 tracking-[0.3em]">{role}</dt>
              <dd className="grid h-16 w-[4.5rem] place-items-center">
                {i === 0 && step === "done" && (
                  <span
                    data-testid="stamp"
                    className="stamp grid size-12 place-items-center rounded-full border-2 border-shu font-display text-[0.95rem] font-bold text-shu"
                  >
                    申請済
                  </span>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </header>

      <ol className="mb-10 flex gap-0 text-[0.82rem]" aria-label="申請の進行状況">
        {["入力", "確認", "完了"].map((label, i) => {
          const current = [["edit"], ["confirm", "sending"], ["done"]][i].includes(step);
          return (
            <li
              key={label}
              aria-current={current ? "step" : undefined}
              className="flex items-center gap-2 border-b-2 border-rule px-5 py-2 text-ink-soft aria-[current=step]:border-shu aria-[current=step]:font-bold aria-[current=step]:text-ink"
            >
              <span className="font-display">{i + 1}</span>
              {label}
            </li>
          );
        })}
      </ol>

      {step === "edit" && (
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_17rem]">
          <form noValidate onSubmit={toConfirm} aria-label="出張旅費精算フォーム" className="space-y-14">
            {errorList.length > 0 && (
              <div
                id="error-summary"
                data-testid="error-summary"
                role="alert"
                tabIndex={-1}
                className="border border-shu bg-shu-wash p-5"
              >
                <h2 className="mb-3 font-bold text-shu">入力内容に{errorList.length}件の不備があります</h2>
                <ul className="grid gap-1 text-[0.86rem] sm:grid-cols-2">
                  {errorList.map(([id, message]) => (
                    <li key={id}>
                      <a href={`#${id}`} className="underline decoration-shu/40 underline-offset-4 hover:decoration-shu">
                        {message}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <section id="applicant" aria-labelledby="applicant-title">
              <div id="applicant-title">
                <SectionHeading no="一" title="申請者" />
              </div>
              <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="name" className={labelText}>氏名 <Required /></label>
                  <input {...text("name")} autoComplete="name" placeholder="山田 太郎" className={control} />
                  <FieldError id="name" message={errors.name} />
                </div>
                <div>
                  <label htmlFor="kana" className={labelText}>フリガナ <Required /></label>
                  <input {...text("kana")} placeholder="ヤマダ タロウ" className={control} />
                  <FieldError id="kana" message={errors.kana} />
                </div>
                <div>
                  <label htmlFor="employeeId" className={labelText}>社員番号 <Required /></label>
                  <input {...text("employeeId")} placeholder="E12345" maxLength={6} className={`${control} sm:max-w-40`} />
                  <FieldError id="employeeId" message={errors.employeeId} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="division" className={labelText}>本部 <Required /></label>
                    <select
                      {...text("division")}
                      onChange={(e) => patch({ division: e.target.value, section: "" })}
                      className={control}
                    >
                      <option value="">選択</option>
                      {Object.keys(DIVISIONS).map((d) => <option key={d}>{d}</option>)}
                    </select>
                    <FieldError id="division" message={errors.division} />
                  </div>
                  <div>
                    <label htmlFor="section" className={labelText}>課 <Required /></label>
                    <select {...text("section")} disabled={!form.division} className={control}>
                      <option value="">{form.division ? "選択" : "本部を先に選択"}</option>
                      {(DIVISIONS[form.division] ?? []).map((s) => <option key={s}>{s}</option>)}
                    </select>
                    <FieldError id="section" message={errors.section} />
                  </div>
                </div>
                <div>
                  <label htmlFor="email" className={labelText}>メールアドレス <Required /></label>
                  <input {...text("email")} type="email" autoComplete="email" placeholder="taro.yamada@example.co.jp" className={control} />
                  <FieldError id="email" message={errors.email} />
                </div>
                <div>
                  <label htmlFor="phone" className={labelText}>
                    電話番号 <span className="text-[0.7rem] font-normal text-ink-soft">任意</span>
                  </label>
                  <input {...text("phone")} type="tel" autoComplete="tel" placeholder="090-1234-5678" className={control} />
                  <FieldError id="phone" message={errors.phone} />
                </div>
              </div>
            </section>

            <section id="trip" aria-labelledby="trip-title">
              <div id="trip-title">
                <SectionHeading no="二" title="出張内容" />
              </div>
              <div className="space-y-6">
                <fieldset>
                  <legend className={labelText}>出張区分 <Required /></legend>
                  <div className="flex gap-2">
                    {[["domestic", "国内"], ["overseas", "海外"]].map(([value, label]) => (
                      <label key={value} className={chip}>
                        <input
                          type="radio"
                          name="tripType"
                          value={value}
                          data-testid={`tripType-${value}`}
                          checked={form.tripType === value}
                          onChange={() => patch({ tripType: value })}
                          className="sr-only"
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </fieldset>

                {form.tripType === "domestic" ? (
                  <div className="reveal grid gap-x-6 gap-y-5 sm:grid-cols-[12rem_1fr]">
                    <div>
                      <label htmlFor="prefecture" className={labelText}>都道府県 <Required /></label>
                      <select {...text("prefecture")} className={control}>
                        <option value="">選択</option>
                        {PREFECTURES.map((p) => <option key={p}>{p}</option>)}
                      </select>
                      <FieldError id="prefecture" message={errors.prefecture} />
                    </div>
                    <div>
                      <label htmlFor="destination" className={labelText}>訪問先 <Required /></label>
                      <input {...text("destination")} placeholder="株式会社サンプル 大阪支社" className={control} />
                      <FieldError id="destination" message={errors.destination} />
                    </div>
                  </div>
                ) : (
                  <div className="reveal grid gap-x-6 gap-y-5 sm:grid-cols-[12rem_1fr]">
                    <div>
                      <label htmlFor="country" className={labelText}>渡航先 <Required /></label>
                      <select {...text("country")} className={control}>
                        <option value="">選択</option>
                        {COUNTRIES.map((c) => <option key={c}>{c}</option>)}
                      </select>
                      <FieldError id="country" message={errors.country} />
                    </div>
                    <div>
                      <label htmlFor="passport" className={labelText}>旅券番号 <Required /></label>
                      <input {...text("passport")} placeholder="TK1234567" maxLength={9} className={`${control} sm:max-w-52`} />
                      <FieldError id="passport" message={errors.passport} />
                    </div>
                    <label className="flex items-center gap-2.5 text-[0.92rem] sm:col-span-2">
                      <input
                        type="checkbox"
                        data-testid="insurance"
                        checked={form.insurance}
                        onChange={(e) => patch({ insurance: e.target.checked })}
                        className="size-4 accent-ink"
                      />
                      海外旅行保険に加入済み
                    </label>
                  </div>
                )}

                <div className="flex flex-wrap items-end gap-x-4 gap-y-5">
                  <div>
                    <label htmlFor="startDate" className={labelText}>出発日 <Required /></label>
                    <input {...text("startDate")} type="date" className={`${control} w-44`} />
                  </div>
                  <span className="pb-2.5 text-ink-soft" aria-hidden>〜</span>
                  <div>
                    <label htmlFor="endDate" className={labelText}>帰着日 <Required /></label>
                    <input {...text("endDate")} type="date" min={form.startDate || undefined} className={`${control} w-44`} />
                  </div>
                  <output data-testid="nights" htmlFor="startDate endDate" className="pb-2.5 font-display text-[1.05rem]">
                    {nights === null ? "" : nights === 0 ? "日帰り" : `${nights}泊${nights + 1}日`}
                  </output>
                  <div className="basis-full">
                    <FieldError id="startDate" message={errors.startDate} />
                    <FieldError id="endDate" message={errors.endDate} />
                  </div>
                </div>

                <fieldset id="purposes" tabIndex={-1} aria-describedby={errors.purposes ? "purposes-error" : undefined}>
                  <legend className={labelText}>
                    出張目的 <Required />
                    <span className="text-[0.72rem] font-normal text-ink-soft">複数選択可</span>
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {PURPOSES.map((p) => (
                      <label key={p} className={chip}>
                        <input
                          type="checkbox"
                          name="purposes"
                          value={p}
                          checked={form.purposes.includes(p)}
                          onChange={(e) =>
                            patch({
                              purposes: e.target.checked
                                ? [...form.purposes, p]
                                : form.purposes.filter((x) => x !== p),
                            })
                          }
                          className="sr-only"
                        />
                        {p}
                      </label>
                    ))}
                  </div>
                  <FieldError id="purposes" message={errors.purposes} />
                  {form.purposes.includes("その他") && (
                    <div className="reveal mt-4">
                      <label htmlFor="purposeOther" className={labelText}>その他の目的 <Required /></label>
                      <input {...text("purposeOther")} placeholder="例：取引先の工場見学" className={control} />
                      <FieldError id="purposeOther" message={errors.purposeOther} />
                    </div>
                  )}
                </fieldset>

                <div>
                  <label htmlFor="report" className={labelText}>
                    出張報告 <Required />
                    <span
                      data-testid="report-count"
                      className={`ml-auto text-[0.75rem] font-normal tabular-nums ${form.report.length > 400 ? "font-bold text-shu" : "text-ink-soft"}`}
                    >
                      {form.report.length} / 400
                    </span>
                  </label>
                  <textarea
                    {...text("report")}
                    rows={5}
                    placeholder="訪問の成果、決定事項、次回までの宿題などを20文字以上で記入してください。"
                    className={`${control} leading-relaxed`}
                  />
                  <FieldError id="report" message={errors.report} />
                </div>
              </div>
            </section>

            <section id="transport-section" aria-labelledby="transport-title">
              <div id="transport-title">
                <SectionHeading no="三" title="交通手段" />
              </div>
              <fieldset id="transport" tabIndex={-1} aria-describedby={errors.transport ? "transport-error" : undefined}>
                <legend className={labelText}>主な交通手段 <Required /></legend>
                <div className="flex flex-wrap gap-2">
                  {TRANSPORTS.map((t) => (
                    <label key={t.value} className={chip}>
                      <input
                        type="radio"
                        name="transport"
                        value={t.value}
                        data-testid={`transport-${t.value}`}
                        checked={form.transport === t.value}
                        onChange={() => patch({ transport: t.value })}
                        className="sr-only"
                      />
                      {t.label}
                    </label>
                  ))}
                </div>
                <FieldError id="transport" message={errors.transport} />
              </fieldset>

              {form.transport === "air" && (
                <div className="reveal mt-5 sm:max-w-64">
                  <label htmlFor="seatClass" className={labelText}>座席クラス <Required /></label>
                  <select {...text("seatClass")} className={control}>
                    <option value="">選択</option>
                    {SEAT_CLASSES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                  <FieldError id="seatClass" message={errors.seatClass} />
                </div>
              )}
              {form.transport === "car" && (
                <div className="reveal mt-5">
                  <label htmlFor="distance" className={labelText}>走行距離 <Required /></label>
                  <div className="flex flex-wrap items-center gap-3">
                    <input {...text("distance")} type="number" min={1} step={1} inputMode="numeric" className={`${control} w-32 text-right tabular-nums`} />
                    <span className="text-[0.9rem]">km × {RATE_PER_KM}円 ＝</span>
                    <output data-testid="mileage" htmlFor="distance" className="font-display text-[1.15rem] tabular-nums">
                      {yen(sum.mileage)}
                    </output>
                    <span className="text-[0.78rem] text-ink-soft">車両燃料費として合計に加算されます</span>
                  </div>
                  <FieldError id="distance" message={errors.distance} />
                </div>
              )}
            </section>

            <section id="expenses" aria-labelledby="expenses-title">
              <div id="expenses-title">
                <SectionHeading no="四" title="経費明細" note={`${form.lines.length}行`} />
              </div>
              <div className="overflow-x-auto">
                <table data-testid="lines" className="w-full min-w-[44rem] border-collapse text-[0.9rem]">
                  <thead>
                    <tr className="border-y border-ink text-left text-[0.76rem] tracking-wider">
                      <th scope="col" className="w-8 py-2 font-medium">No.</th>
                      <th scope="col" className="w-40 px-1.5 py-2 font-medium">日付</th>
                      <th scope="col" className="w-32 px-1.5 py-2 font-medium">費目</th>
                      <th scope="col" className="px-1.5 py-2 font-medium">内容</th>
                      <th scope="col" className="w-32 px-1.5 py-2 text-right font-medium">金額（円）</th>
                      <th scope="col" className="w-16 px-1.5 py-2 text-center font-medium">領収書</th>
                      <th scope="col" className="w-28 py-2"><span className="sr-only">操作</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {form.lines.map((l, i) => {
                      const n = i + 1;
                      const cell = (field: string) => ({
                        ...bind(`line-${l.id}-${field}`),
                        "data-testid": `line-${n}-${field}`,
                      });
                      return (
                        <tr key={l.id} data-testid={`line-${n}`} className="reveal border-b border-rule align-top">
                          <td className="py-3 font-display tabular-nums text-ink-soft">{n}</td>
                          <td className="px-1.5 py-1.5">
                            <input
                              {...cell("date")}
                              type="date"
                              aria-label={`明細${n} 日付`}
                              value={l.date}
                              onChange={(e) => patchLine(l.id, { date: e.target.value })}
                              className={control}
                            />
                          </td>
                          <td className="px-1.5 py-1.5">
                            <select
                              {...cell("category")}
                              aria-label={`明細${n} 費目`}
                              value={l.category}
                              onChange={(e) => patchLine(l.id, { category: e.target.value })}
                              className={control}
                            >
                              <option value="">選択</option>
                              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                            </select>
                          </td>
                          <td className="px-1.5 py-1.5">
                            <input
                              {...cell("note")}
                              aria-label={`明細${n} 内容`}
                              value={l.note}
                              onChange={(e) => patchLine(l.id, { note: e.target.value })}
                              placeholder="東京→新大阪 往復"
                              className={control}
                            />
                          </td>
                          <td className="px-1.5 py-1.5">
                            <input
                              {...cell("amount")}
                              type="number"
                              min={1}
                              step={1}
                              inputMode="numeric"
                              aria-label={`明細${n} 金額`}
                              value={l.amount}
                              onChange={(e) => patchLine(l.id, { amount: e.target.value })}
                              className={`${control} text-right tabular-nums`}
                            />
                          </td>
                          <td className="px-1.5 py-3.5 text-center">
                            <input
                              type="checkbox"
                              data-testid={`line-${n}-receipt`}
                              aria-label={`明細${n} 領収書あり`}
                              checked={l.receipt}
                              onChange={(e) => patchLine(l.id, { receipt: e.target.checked })}
                              className="size-4 accent-ink"
                            />
                          </td>
                          <td className="py-2.5 text-right text-[0.8rem] whitespace-nowrap">
                            <button
                              type="button"
                              data-testid={`line-${n}-duplicate`}
                              aria-label={`明細${n}を複製`}
                              onClick={() => addLine(l)}
                              className="px-1.5 py-1 underline decoration-rule underline-offset-4 hover:decoration-ink"
                            >
                              複製
                            </button>
                            <button
                              type="button"
                              data-testid={`line-${n}-remove`}
                              aria-label={`明細${n}を削除`}
                              disabled={form.lines.length === 1}
                              onClick={() => patch({ lines: form.lines.filter((x) => x.id !== l.id) })}
                              className="px-1.5 py-1 text-shu underline decoration-shu/30 underline-offset-4 hover:decoration-shu disabled:text-ink-soft/40 disabled:no-underline"
                            >
                              削除
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {form.lines.map((l) =>
                ["date", "category", "note", "amount"].map((field) => (
                  <FieldError key={`${l.id}-${field}`} id={`line-${l.id}-${field}`} message={errors[`line-${l.id}-${field}`]} />
                )),
              )}
              <button
                type="button"
                data-testid="add-line"
                disabled={form.lines.length >= 10}
                onClick={() => addLine()}
                className={`${ghostButton} mt-4 disabled:opacity-40`}
              >
                ＋ 明細を追加
              </button>
              {form.lines.length >= 10 && (
                <span className="ml-3 text-[0.8rem] text-ink-soft">明細は10行までです</span>
              )}

              {missingReceipt && (
                <div className="reveal mt-6">
                  <label htmlFor="noReceiptReason" className={labelText}>領収書がない理由 <Required /></label>
                  <textarea {...text("noReceiptReason")} rows={2} placeholder="例：券売機で領収書が発行されなかったため" className={control} />
                  <FieldError id="noReceiptReason" message={errors.noReceiptReason} />
                </div>
              )}

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-rule pt-6">
                <button
                  type="button"
                  role="switch"
                  id="advance"
                  data-testid="advance"
                  aria-checked={form.advance}
                  onClick={() => patch({ advance: !form.advance })}
                  className="group flex items-center gap-3 text-[0.92rem]"
                >
                  <span className="relative h-6 w-11 border border-ink bg-sheet transition-colors group-aria-checked:bg-ink">
                    <span className="absolute top-0.5 left-0.5 size-[1.125rem] bg-ink transition-transform duration-200 ease-out group-aria-checked:translate-x-5 group-aria-checked:bg-sheet" />
                  </span>
                  仮払金を受領済み
                </button>
                {form.advance && (
                  <div className="reveal flex items-center gap-2">
                    <label htmlFor="advanceAmount" className="text-[0.82rem] font-medium">仮払金額</label>
                    <input {...text("advanceAmount")} type="number" min={1} step={1} inputMode="numeric" className={`${control} w-36 text-right tabular-nums`} />
                    <span className="text-[0.9rem]">円</span>
                  </div>
                )}
                <div className="basis-full">
                  <FieldError id="advanceAmount" message={errors.advanceAmount} />
                </div>
              </div>
            </section>

            <section id="approval" aria-labelledby="approval-title">
              <div id="approval-title">
                <SectionHeading no="五" title="承認・添付" />
              </div>
              <div className="grid gap-x-6 gap-y-6 sm:grid-cols-2">
                <div>
                  <label htmlFor="approver" className={labelText}>承認者 <Required /></label>
                  <ApproverCombobox value={form.approver} invalid={Boolean(errors.approver)} onChange={(approver) => patch({ approver })} />
                  <FieldError id="approver" message={errors.approver} />
                </div>

                <div>
                  <label htmlFor="projectCode" className={labelText}>
                    プロジェクトコード <span className="text-[0.7rem] font-normal text-ink-soft">任意・3件まで</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="projectCode"
                      data-testid="projectCode"
                      value={codeDraft}
                      placeholder="PJ-0001"
                      aria-invalid={Boolean(codeError)}
                      aria-describedby={codeError ? "projectCode-error" : undefined}
                      onChange={(e) => {
                        setCodeDraft(e.target.value);
                        setCodeError("");
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                          e.preventDefault();
                          addCode();
                        }
                      }}
                      className={control}
                    />
                    <button type="button" data-testid="projectCode-add" onClick={addCode} className={`${ghostButton} shrink-0`}>
                      追加
                    </button>
                  </div>
                  <FieldError id="projectCode" message={codeError} />
                  {form.projectCodes.length > 0 && (
                    <ul data-testid="projectCodes" aria-label="登録済みのプロジェクトコード" className="mt-2.5 flex flex-wrap gap-2">
                      {form.projectCodes.map((code) => (
                        <li key={code} className="reveal flex items-center gap-1 border border-ink py-0.5 pr-1 pl-2.5 text-[0.82rem] tabular-nums">
                          {code}
                          <button
                            type="button"
                            aria-label={`${code} を削除`}
                            onClick={() => patch({ projectCodes: form.projectCodes.filter((c) => c !== code) })}
                            className="grid size-5 place-items-center text-ink-soft hover:text-shu"
                          >
                            ×
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <fieldset>
                  <legend className={labelText}>精算方法</legend>
                  <div className="flex flex-wrap gap-2">
                    {[["bank", "給与口座へ振込"], ["cash", "現金受取"]].map(([value, label]) => (
                      <label key={value} className={chip}>
                        <input
                          type="radio"
                          name="payment"
                          value={value}
                          data-testid={`payment-${value}`}
                          checked={form.payment === value}
                          onChange={() => patch({ payment: value })}
                          className="sr-only"
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div>
                  <label htmlFor="priority" className={labelText}>
                    優先度
                    <output data-testid="priority-label" htmlFor="priority" className="ml-auto font-display text-[0.95rem]">
                      {PRIORITIES[form.priority - 1]}
                    </output>
                  </label>
                  <input
                    id="priority"
                    data-testid="priority"
                    type="range"
                    min={1}
                    max={5}
                    step={1}
                    value={form.priority}
                    aria-valuetext={PRIORITIES[form.priority - 1]}
                    onChange={(e) => patch({ priority: Number(e.target.value) })}
                    className="w-full accent-shu"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="files" className={labelText}>
                    添付ファイル
                    <span className="text-[0.72rem] font-normal text-ink-soft">
                      任意・PDF / PNG / JPEG・1件5MBまで・{MAX_FILES}件まで
                    </span>
                  </label>
                  <input
                    id="files"
                    data-testid="files"
                    type="file"
                    multiple
                    accept=".pdf,.png,.jpg,.jpeg"
                    aria-invalid={Boolean(fileError)}
                    aria-describedby={fileError ? "files-error" : undefined}
                    onChange={(e) => {
                      addFiles(e.target.files);
                      e.target.value = "";
                    }}
                    className="block w-full border border-dashed border-rule p-3 text-[0.85rem] text-ink-soft file:mr-4 file:border file:border-ink file:bg-sheet file:px-3 file:py-1.5 file:text-[0.85rem] file:font-medium file:text-ink hover:border-ink"
                  />
                  <FieldError id="files" message={fileError} />
                  {files.length > 0 && (
                    <ul data-testid="file-list" aria-label="添付済みファイル" className="mt-3 divide-y divide-rule border-y border-rule text-[0.88rem]">
                      {files.map((f, i) => (
                        <li key={`${f.name}-${i}`} className="reveal flex items-center gap-3 py-2">
                          <span className="min-w-0 flex-1 truncate">{f.name}</span>
                          <span className="tabular-nums text-ink-soft">{Math.max(1, Math.round(f.size / 1024)).toLocaleString("ja-JP")} KB</span>
                          <button
                            type="button"
                            aria-label={`${f.name} を取り消す`}
                            onClick={() => setFiles(files.filter((_, j) => j !== i))}
                            className="text-[0.8rem] text-shu underline decoration-shu/30 underline-offset-4 hover:decoration-shu"
                          >
                            取消
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className="mt-8">
                <label className="flex items-start gap-3 text-[0.92rem] leading-relaxed">
                  <input
                    {...bind("agree")}
                    type="checkbox"
                    checked={form.agree}
                    onChange={(e) => patch({ agree: e.target.checked })}
                    className="mt-1 size-4 accent-ink"
                  />
                  <span>記載内容に相違がなく、旅費規程に基づく申請であることを確認しました。</span>
                </label>
                <FieldError id="agree" message={errors.agree} />
              </div>
            </section>

            <div className="flex flex-wrap items-center gap-3 border-t-[3px] border-double border-ink pt-6">
              <button
                type="submit"
                data-testid="to-confirm"
                className="bg-ink px-8 py-3 font-bold tracking-[0.15em] text-sheet transition-colors hover:bg-shu"
              >
                確認へ進む
              </button>
              <button type="button" data-testid="save-draft" onClick={saveDraft} className={ghostButton}>下書き保存</button>
              <button type="button" data-testid="load-draft" onClick={loadDraft} className={ghostButton}>下書きを復元</button>
              <button
                type="button"
                data-testid="open-reset"
                onClick={() => resetDialog.current?.showModal()}
                className="ml-auto px-2 py-2 text-[0.85rem] text-ink-soft underline decoration-rule underline-offset-4 hover:text-shu"
              >
                入力をすべて消去
              </button>
              <p role="status" data-testid="notice" className="basis-full text-[0.85rem] text-ok empty:hidden">{notice}</p>
            </div>
          </form>

          <aside aria-label="精算サマリー" className="h-fit space-y-8 lg:sticky lg:top-8">
            <div>
              <h2 className="mb-3 text-[0.75rem] tracking-[0.3em] text-ink-soft">差引精算額</h2>
              <p data-testid="settle" className={`font-display text-[2.4rem] leading-none tabular-nums ${sum.settle < 0 ? "text-shu" : ""}`}>
                {yen(Math.abs(sum.settle))}
              </p>
              <p className="mt-2 text-[0.78rem] text-ink-soft">
                {sum.settle < 0 ? "会社へ返金する金額です" : "申請者へ支払われる金額です"}
              </p>
              <dl className="mt-5 space-y-1.5 border-t border-ink pt-4 text-[0.86rem] tabular-nums">
                <div className="flex justify-between"><dt>明細小計</dt><dd data-testid="lines-total">{yen(sum.lines)}</dd></div>
                {form.transport === "car" && (
                  <div className="flex justify-between"><dt>車両燃料費</dt><dd>{yen(sum.mileage)}</dd></div>
                )}
                <div className="flex justify-between font-bold"><dt>経費合計</dt><dd data-testid="total">{yen(sum.total)}</dd></div>
                {form.advance && (
                  <div className="flex justify-between text-shu"><dt>仮払金</dt><dd data-testid="advance-total">−{yen(sum.advance)}</dd></div>
                )}
              </dl>
            </div>
            <nav aria-label="セクション">
              <h2 className="mb-3 flex items-baseline justify-between text-[0.75rem] tracking-[0.3em] text-ink-soft">
                記入状況
                <span data-testid="progress" className="tracking-normal tabular-nums">{doneSections.length} / {SECTIONS.length}</span>
              </h2>
              <ol className="border-t border-ink text-[0.9rem]">
                {SECTIONS.map((s) => {
                  const done = doneSections.includes(s);
                  return (
                    <li key={s.id} className="border-b border-rule">
                      <a href={`#${s.id === "transport" ? "transport-section" : s.id}`} className="flex items-baseline gap-3 py-2 hover:text-shu">
                        <span className="font-display text-shu">{s.no}</span>
                        {s.title}
                        <span data-testid={`status-${s.id}`} className={`ml-auto text-[0.75rem] ${done ? "font-bold text-ok" : "text-ink-soft"}`}>
                          {done ? "記入済" : "未完了"}
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ol>
            </nav>
          </aside>
        </div>
      )}

      {(step === "confirm" || step === "sending") && (
        <section aria-labelledby="step-heading" className="reveal max-w-[52rem]">
          <h2 id="step-heading" tabIndex={-1} className="mb-2 font-display text-[1.6rem] font-bold tracking-[0.12em]">
            申請内容の確認
          </h2>
          <p className="mb-8 text-[0.9rem] text-ink-soft">まだ申請は完了していません。内容を確かめてから申請してください。</p>
          <dl data-testid="confirm-list" className="border-t border-ink text-[0.92rem]">
            {confirmRows.map(([label, value]) => (
              <div key={label} className="grid gap-1 border-b border-rule py-3 sm:grid-cols-[11rem_1fr]">
                <dt className="text-[0.8rem] font-medium tracking-wide text-ink-soft">{label}</dt>
                <dd className="whitespace-pre-wrap break-words">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-8 overflow-x-auto">
            <table data-testid="confirm-lines" className="w-full min-w-[34rem] border-collapse text-[0.9rem]">
              <caption className="mb-2 text-left text-[0.8rem] font-medium tracking-wide text-ink-soft">経費明細</caption>
              <thead>
                <tr className="border-y border-ink text-left text-[0.76rem] tracking-wider">
                  <th scope="col" className="py-2 font-medium">日付</th>
                  <th scope="col" className="py-2 font-medium">費目</th>
                  <th scope="col" className="py-2 font-medium">内容</th>
                  <th scope="col" className="py-2 font-medium">領収書</th>
                  <th scope="col" className="py-2 text-right font-medium">金額</th>
                </tr>
              </thead>
              <tbody>
                {form.lines.map((l) => (
                  <tr key={l.id} className="border-b border-rule">
                    <td className="py-2 tabular-nums">{slash(l.date)}</td>
                    <td className="py-2">{l.category}</td>
                    <td className="py-2">{l.note || "—"}</td>
                    <td className="py-2">{l.receipt ? "あり" : "なし"}</td>
                    <td className="py-2 text-right tabular-nums">{yen(num(l.amount))}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="tabular-nums">
                {form.transport === "car" && (
                  <tr><th scope="row" colSpan={4} className="py-1.5 text-right font-normal">車両燃料費</th><td className="py-1.5 text-right">{yen(sum.mileage)}</td></tr>
                )}
                <tr><th scope="row" colSpan={4} className="py-1.5 text-right font-normal">経費合計</th><td className="py-1.5 text-right">{yen(sum.total)}</td></tr>
                {form.advance && (
                  <tr><th scope="row" colSpan={4} className="py-1.5 text-right font-normal">仮払金</th><td className="py-1.5 text-right text-shu">−{yen(sum.advance)}</td></tr>
                )}
                <tr className="border-t border-ink font-display text-[1.2rem]">
                  <th scope="row" colSpan={4} className="py-2.5 text-right">{sum.settle < 0 ? "返金額" : "差引精算額"}</th>
                  <td data-testid="confirm-settle" className="py-2.5 text-right">{yen(Math.abs(sum.settle))}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          {missingReceipt && (
            <p className="mt-4 text-[0.88rem]"><span className="text-ink-soft">領収書がない理由：</span>{form.noReceiptReason}</p>
          )}
          <div className="mt-10 flex flex-wrap items-center gap-3 border-t-[3px] border-double border-ink pt-6">
            <button
              type="button"
              data-testid="submit"
              disabled={step === "sending"}
              aria-busy={step === "sending"}
              onClick={submit}
              className="bg-shu px-8 py-3 font-bold tracking-[0.15em] text-sheet transition-colors hover:bg-ink disabled:bg-ink-soft"
            >
              {step === "sending" ? "送信中…" : "この内容で申請する"}
            </button>
            <button
              type="button"
              data-testid="back-to-edit"
              disabled={step === "sending"}
              onClick={() => setStep("edit")}
              className={`${ghostButton} disabled:opacity-40`}
            >
              修正する
            </button>
          </div>
        </section>
      )}

      {step === "done" && (
        <section aria-labelledby="step-heading" className="reveal max-w-[52rem]">
          <h2 id="step-heading" tabIndex={-1} className="font-display text-[1.6rem] font-bold tracking-[0.12em]">
            申請を受け付けました
          </h2>
          <p className="mt-6 text-[0.8rem] tracking-[0.3em] text-ink-soft">受付番号</p>
          <p data-testid="receipt-no" className="font-display text-[2.6rem] leading-tight tabular-nums text-shu">
            {receiptNo(JSON.stringify(payload))}
          </p>
          <p className="mt-4 max-w-[38rem] text-[0.92rem] leading-relaxed">
            {form.approver} さんへ承認依頼を送信しました。結果は {form.email} にお知らせします。
          </p>
          <h3 className="mt-10 mb-2 text-[0.8rem] font-medium tracking-wide text-ink-soft">送信データ</h3>
          <pre data-testid="submitted-json" className="max-h-96 overflow-auto border border-rule bg-sheet p-4 font-mono text-[0.78rem] leading-relaxed">
            {payloadJson}
          </pre>
          <button type="button" data-testid="new-request" onClick={reset} className={`${ghostButton} mt-8`}>
            新しい申請を作成
          </button>
        </section>
      )}

      <dialog
        ref={resetDialog}
        data-testid="reset-dialog"
        aria-labelledby="reset-title"
        className="m-auto w-[min(26rem,calc(100vw-2rem))] border border-ink bg-sheet p-7 text-ink shadow-[8px_8px_0_0_var(--color-ink)] backdrop:bg-ink/40"
      >
        <h2 id="reset-title" className="font-display text-[1.25rem] font-bold tracking-[0.1em]">入力をすべて消去しますか？</h2>
        <p className="mt-3 text-[0.9rem] leading-relaxed text-ink-soft">
          入力中の内容と添付ファイルが消去されます。保存済みの下書きは残ります。
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" data-testid="reset-cancel" onClick={() => resetDialog.current?.close()} className={ghostButton}>
            キャンセル
          </button>
          <button
            type="button"
            data-testid="reset-confirm"
            onClick={() => {
              reset();
              resetDialog.current?.close();
            }}
            className="bg-shu px-5 py-2 text-[0.88rem] font-bold text-sheet hover:bg-ink"
          >
            消去する
          </button>
        </div>
      </dialog>
    </div>
  );
}
