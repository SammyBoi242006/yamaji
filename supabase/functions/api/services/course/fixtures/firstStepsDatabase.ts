import { PGlite } from "npm:@electric-sql/pglite@0.6.2";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

type Snapshot = { snapshot?: { question?: { level?: string } } };
type Filter = { column: string; operator: string; value: unknown };
type Result = { data: unknown; error: { code?: string; message: string } | null; count?: number };

class Query {
  private filters: Filter[] = [];
  private ordering?: string;
  private maximum?: number;
  private first = false;
  private count = false;
  private db: PGlite;
  private table: string;
  constructor(db: PGlite, table: string) { this.db = db; this.table = table; }
  select(_columns: string, options?: { count?: string }) {
    if (options?.count) this.count = true;
    return this;
  }
  eq(column: string, value: unknown) { this.filters.push({ column, value, operator: "=" }); return this; }
  lte(column: string, value: unknown) { this.filters.push({ column, value, operator: "<=" }); return this; }
  is(column: string, value: unknown) { this.filters.push({ column, value, operator: "is" }); return this; }
  not(column: string, operator: string, value: unknown) { if (operator !== "is") throw new Error(operator); this.filters.push({ column, value, operator: "is not" }); return this; }
  in(column: string, values: string[]) { this.filters.push({ column, value: values, operator: "in" }); return this; }
  or(filter: string) { throw new Error("Unexpected OR filter " + filter); }
  order(column: string, options: { ascending?: boolean } = {}) { this.ordering = column + (options.ascending === false ? " desc" : " asc"); return this; }
  limit(number: number) { this.maximum = number; return this; }
  single() { this.first = true; return this; }
  maybeSingle() { this.first = true; return this; }
  async upsert(row: { learner_id: string; settings: unknown }): Promise<Result> {
    if (this.table !== "smart_preferences") throw new Error("Unexpected write to " + this.table);
    await this.db.query("insert into public.smart_preferences(learner_id,settings) values ($1,$2) on conflict (learner_id) do update set settings=excluded.settings",
      [row.learner_id, row.settings]);
    return { data: null, error: null };
  }
  then(resolve: (result: Result) => unknown, reject?: (error: unknown) => unknown) { return this.execute().then(resolve, reject); }
  private async execute(): Promise<Result> {
    const parameters: unknown[] = [];
    const clauses = this.filters.map(({ column, operator, value }) => {
      if (value === null) return [column, operator, "null"].join(" ");
      if (operator === "in") {
        const ids = (value as string[]).map(id => "$" + parameters.push(id));
        return column + " in (" + ids.join(",") + ")";
      }
      return column + " " + operator + " $" + parameters.push(value);
    });
    const query = "select * from public." + this.table + (clauses.length ? " where " + clauses.join(" and ") : "") +
      (this.ordering ? " order by " + this.ordering : "");
    const { rows } = await this.db.query<Snapshot>(query, parameters);
    const data = rows.slice(0, this.maximum).map(row => this.table === "smart_reviews" ? { ...row, level: row.snapshot?.question?.level } : row);
    return { data: this.first ? data[0] ?? null : data, count: this.count ? rows.length : undefined, error: null };
  }
}

export async function firstStepsDatabase(learner: string) {
  const db = new PGlite();
  await db.exec("create role anon; create role authenticated; create role service_role; create schema auth; create table auth.users(id uuid primary key);");
  await db.exec("create table public.profiles(id uuid primary key, target_level text, daily_goal_minutes int, preferred_subjects text[]);");
  for (const file of ["20261209000003_smart_learning.sql", "20261209000004_courses.sql", "20261209000005_smart_existing_evidence.sql",
    "20261209000006_timed_course_runs.sql", "20261209000007_learn_evidence.sql", "20261209000008_first_steps_coverage.sql"]) {
    const sql = await Deno.readTextFile(new URL("../../../../../migrations/" + file, import.meta.url));
    await db.exec(sql);
  }
  await db.query("insert into auth.users(id) values ($1)", [learner]);
  const client = {
    from: (table: string) => new Query(db, table),
    async rpc(name: string, args: Record<string, unknown>): Promise<Result> {
      try {
        const values = Object.values(args).map(value => value === null || typeof value !== "object" ? value : JSON.stringify(value));
        const call = "public." + name + "(" + values.map((_, i) => "$" + (i + 1)).join(",") + ")";
        const sql = name === "learn_evidence" ? "select coalesce(jsonb_agg(row), '[]'::jsonb) as value from " + call + " as row" :
          "select " + call + " as value";
        const { rows } = await db.query<{ value: unknown }>(sql, values);
        return { data: rows[0]?.value ?? null, error: null };
      } catch (error) {
        return { data: null, error: { code: (error as { code?: string }).code, message: (error as Error).message } };
      }
    },
  } as unknown as SupabaseClient;
  return { db, client };
}
