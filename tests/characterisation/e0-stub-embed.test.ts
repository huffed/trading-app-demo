/**
 * E0 (decision 0014): the database stub's embeds and `.not()`, as the 5-minute manage tick uses them (live-exit.test.ts).
 * An embed is joined through the foreign key the migrations leave (tests/helpers/migration-foreign-keys.ts), so a
 * migration that moves a key moves the join, and one the stub cannot follow fails here. An embed, a filter or a `.not()`
 * the stub does not support is recorded (docs/DEBT.md D-47). Nothing here reaches out: `fetch` throws and the broker
 * registry is mocked to throw, as in every E0 file.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeDatabase, type Row } from "../helpers/fake-supabase";
import { foreignKeys, type ForeignKey } from "../helpers/migration-foreign-keys";
import { readMigrations } from "../helpers/migration-schema";
import { readEmbeds } from "../helpers/postgrest-embeds";

vi.mock("@/lib/brokers/registry", () => ({
  getBrokerAdapter: vi.fn(() => {
    throw new Error("E0 stub: the broker adapter was reached");
  }),
}));

const USER = "00000000-0000-4000-8000-0000000000e0";
const ALGO_ID = "52e911a6-b4ed-4507-b0a3-5414e40ec16c";
const POSITION_ID = "00000000-0000-4000-8000-000000000001";
const MISSING = "00000000-0000-4000-8000-000000000000";
const POSITION: Row = {
  id: POSITION_ID,
  user_id: USER,
  algorithm_id: ALGO_ID,
  ticker: "XAU/USD",
  entry_price: 1,
  quantity: 1,
  notional_value: 1,
};

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.reject(new Error("E0 stub: network")))
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/** A table's keys as `<column> -> <parent>.<column>`, after a further migration when one is given. */
function keysOf(table: string, sql?: string): string[] {
  const probe = sql === undefined ? [] : [{ file: "99999_probe.sql", sql }];
  return foreignKeys([...readMigrations(), ...probe])
    .filter((k) => k.table === table)
    .map((k) => `${k.column} -> ${k.parent}.${k.parentColumn}`);
}

describe("E0: the stub's foreign keys are the migrations'", () => {
  it("derives the keys of the tables the manage tick embeds from (00011:7, 00012:6-7, 00031:37,56)", () => {
    expect(keysOf("paper_positions")).toEqual(["algorithm_id -> algorithms.id"]);
    expect(keysOf("activity_log")).toEqual([
      "algorithm_id -> algorithms.id",
      "position_id -> paper_positions.id",
    ]);
    expect(keysOf("llm_decisions")).toEqual([
      "algorithm_id -> algorithms.id",
      "paper_position_id -> paper_positions.id",
    ]);
  });

  it("reads ALTER TABLE's keys, with or without the schema (00016:6, 00018:27, 00042:82), and none to auth.users", () => {
    expect(keysOf("algorithms")).toEqual([
      "broker_connection_id -> broker_connections.id",
      "portfolio_id -> portfolios.id",
      "strategy_id -> strategies.id",
    ]);
  });

  it.each([
    ["drop column position_id", ["algorithm_id -> algorithms.id"]],
    ["drop constraint activity_log_position_id_fkey", ["algorithm_id -> algorithms.id"]],
    [
      "add column if not exists algorithm_id uuid references public.portfolios(id)",
      ["algorithm_id -> algorithms.id", "position_id -> paper_positions.id"],
    ],
    [
      "add column note text default 'references x(y)', add column decision_id uuid references llm_decisions(id)",
      [
        "algorithm_id -> algorithms.id",
        "position_id -> paper_positions.id",
        "decision_id -> llm_decisions.id",
      ],
    ],
  ])("follows a later migration: alter table activity_log %s", (action, keys) => {
    expect(keysOf("activity_log", `alter table public.activity_log ${action};`)).toEqual(keys);
  });

  it.each([
    "alter table public.llm_decisions add constraint llm_decisions_bar_fkey foreign key (bar_id) references public.bars(id)",
    "alter table public.llm_decisions add foreign key (bar_id) references public.bars(id)",
    "alter table public.llm_decisions add column bar_id uuid references public.bars",
    "alter table public.llm_decisions add bar_id uuid references public.bars(id)",
    "alter table public.llm_decisions rename column paper_position_id to position_id",
    "alter table public.algorithms rename to strategies_live",
    "alter table public.algorithms drop column id",
    "alter table public.algorithms drop constraint algorithms_pkey cascade",
    "create table public.llm_decisions (id uuid)",
    "create table public.fills (position_id uuid, foreign key (position_id) references public.paper_positions(id))",
    "drop table public.llm_decisions cascade",
    "do $$ begin alter table public.llm_decisions drop constraint llm_decisions_paper_position_id_fkey; end $$",
  ])("throws on a statement it cannot read, naming the migration: %s", (sql) => {
    expect(() => keysOf("llm_decisions", `${sql};`)).toThrow(
      /^99999_probe\.sql: the E0 database stub cannot read/
    );
  });
});

describe("E0: the stub joins an embed through that key", () => {
  it("drops a row an !inner embed misses, filters on the embedded table, and hands out its row whole", async () => {
    const db = new FakeDatabase({
      algorithms: [{ id: ALGO_ID, status: "paused" }],
      paper_positions: [POSITION, { ...POSITION, id: MISSING, algorithm_id: MISSING }],
    });
    const select = () =>
      db.client().from("paper_positions").select("*, algorithms!inner(id, status)");
    const rows = (await select()).data as Row[];
    expect(rows.map((r) => [r.id, (r.algorithms as Row).status])).toEqual([
      [POSITION_ID, "paused"],
    ]);
    expect((await select().eq("algorithms.status", "active")).data).toEqual([]);
  });

  it.each([
    ["activity_log", "position_id", { user_id: USER, event_type: "stop_loss_hit" }],
    ["llm_decisions", "paper_position_id", { trade_outcome: null }],
  ])("%s to paper_positions: through %s, none where it is NULL", async (table, key, row) => {
    const db = new FakeDatabase({
      algorithms: [{ id: ALGO_ID }],
      paper_positions: [POSITION],
      [table]: [{ ...row, [key]: POSITION_ID }, row],
    });
    const { data } = await db.client().from(table).select("id, paper_positions!inner(ticker)");
    const rows = data as Row[];
    expect(rows.map((r) => (r.paper_positions as Row).id)).toEqual([POSITION_ID]);
  });
});

describe("E0: the stub records an embed or a filter it does not support", () => {
  it.each([
    "algorithms(id)",
    "algorithms!left(id)",
    "algorithms!paper_positions_algorithm_id_fkey!inner(id)",
    "algo:algorithms!inner(id)",
    "...algorithms!inner(id)",
    "algorithms!inner(id, portfolios!inner(id))",
    "algorithms!inner(portfolios(id))",
  ])("an embed other than <table>!inner(<columns>): %s", async (columns) => {
    const db = new FakeDatabase();
    await db.client().from("paper_positions").select(columns);
    expect(db.unsupported.splice(0)).toEqual([
      `from("paper_positions") select("${columns}"), not <table>!inner(<columns>)`,
    ]);
  });

  it("an embed of a table that no key or several keys refer to, one-to-many included", async () => {
    const db = new FakeDatabase();
    await db.client().from("paper_positions").select("llm_decisions!inner(id)");
    expect(db.unsupported.splice(0)).toEqual([
      'from("paper_positions") select("llm_decisions!inner(id)"), joined by 0 foreign keys',
    ]);
    const key: ForeignKey = { table: "a", column: "b1", parent: "b", parentColumn: "id" };
    expect(readEmbeds("a", "b!inner(id)", false, [key, { ...key, column: "b2" }])).toEqual({
      joins: [],
      refused: ['select("b!inner(id)"), joined by 2 foreign keys'],
    });
  });

  it("an embed on a write", async () => {
    const db = new FakeDatabase();
    const from = () => db.client().from("paper_positions");
    await from().update({ ticker: "x" }).eq("id", POSITION_ID).select("id, algorithms!inner(id)");
    expect(db.unsupported.splice(0)).toEqual([
      'from("paper_positions") select("algorithms!inner(id)"), an embed on a write',
    ]);
  });

  it("a filter on a table the read does not embed, or deeper", async () => {
    const db = new FakeDatabase();
    const from = () => db.client().from("paper_positions");
    await from().select("*").eq("algorithms.status", "active");
    await from().select("*, algorithms!inner(id)").is("algorithms.portfolios.id", null);
    await from().update({ ticker: "x" }).eq("algorithms.status", "active");
    expect(db.unsupported.splice(0)).toEqual([
      'from("paper_positions") eq("algorithms.status"), a filter on a table the read does not embed',
      'from("paper_positions") is("algorithms.portfolios.id"), a filter on a table the read does not embed',
      'from("paper_positions") eq("algorithms.status"), a filter on a table the read does not embed',
    ]);
  });
});

describe("E0: the stub's not()", () => {
  it("not(column, 'is', null) keeps the rows where the column is set", async () => {
    const db = new FakeDatabase({
      algorithms: [{ id: ALGO_ID }],
      paper_positions: [POSITION, { ...POSITION, id: MISSING, broker_position_id: "b-1" }],
    });
    const from = () => db.client().from("paper_positions");
    const { data } = await from().select("*").not("broker_position_id", "is", null);
    expect((data as Row[]).map((r) => r.broker_position_id)).toEqual(["b-1"]);
  });

  it.each([
    ["eq", "open"],
    ["in", "(open,closed)"],
    ["is", "null"],
    ["is", undefined],
    ["toString", null],
    ["constructor", null],
  ])("records not(column, '%s', %s): any but is null, true or false", async (op, value) => {
    const db = new FakeDatabase();
    await db.client().from("paper_positions").select("*").not("status", op, value);
    expect(db.unsupported.splice(0)).toEqual([
      `from("paper_positions") not("status", "${op}", ${String(value)}), not is null, true or false`,
    ]);
  });
});
