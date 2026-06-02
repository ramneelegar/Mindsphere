import fs from "fs";
import path from "path";
import { createClient } from "@supabase/supabase-js";

// Supabase configuration
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

let supabase: any = null;

if (SUPABASE_URL && SUPABASE_ANON_KEY) {
  try {
    supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: false
      }
    });
    console.log("Database Engine: Connected successfully to Supabase!");
  } catch (err: any) {
    console.warn("Database Fallback: Could not initialize Supabase client. Defaulting to local sandbox database.", err.message);
  }
}

export const isSupabaseActive = () => {
  return supabase !== null;
};

export const getSupabaseClient = () => {
  return supabase;
};

// Simple file-based backup database for immediate local run & sandbox preview
const DATA_DIR = path.join(process.cwd(), "data");

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

class ClientCollection<T extends { id?: string }> {
  private filePath: string;
  private collectionName: string;

  constructor(collectionName: string) {
    this.collectionName = collectionName;
    this.filePath = path.join(DATA_DIR, `${collectionName}.json`);
    if (!fs.existsSync(this.filePath)) {
      fs.writeFileSync(this.filePath, JSON.stringify([]));
    }
  }

  private read(): T[] {
    try {
      const content = fs.readFileSync(this.filePath, "utf-8");
      return JSON.parse(content || "[]");
    } catch (e) {
      return [];
    }
  }

  private write(data: T[]) {
    fs.writeFileSync(this.filePath, JSON.stringify(data, null, 2));
  }

  async find(query: Partial<T> = {}): Promise<T[]> {
    if (supabase) {
      try {
        let q = supabase.from(this.collectionName).select("*");
        for (const key in query) {
          q = q.eq(key, query[key]);
        }
        const { data, error } = await q;
        if (error) {
          console.warn(`Supabase find failover (${this.collectionName}):`, error.message);
        } else if (data) {
          return data;
        }
      } catch (err: any) {
        console.warn(`Supabase find exception (${this.collectionName}):`, err.message);
      }
    }

    const items = this.read();
    return items.filter((item) => {
      for (const key in query) {
        if (item[key as keyof T] !== query[key]) {
          return false;
        }
      }
      return true;
    });
  }

  async findOne(query: Partial<T>): Promise<T | null> {
    if (supabase) {
      try {
        let q = supabase.from(this.collectionName).select("*");
        for (const key in query) {
          q = q.eq(key, query[key]);
        }
        const { data, error } = await q.limit(1).maybeSingle();
        if (error) {
          console.warn(`Supabase findOne failover (${this.collectionName}):`, error.message);
        } else if (data) {
          return data;
        }
      } catch (err: any) {
        console.warn(`Supabase findOne exception (${this.collectionName}):`, err.message);
      }
    }

    const items = this.read();
    const found = items.find((item) => {
      for (const key in query) {
        if (item[key as keyof T] !== query[key]) {
          return false;
        }
      }
      return true;
    });
    return found || null;
  }

  async findById(id: string): Promise<T | null> {
    if (supabase) {
      try {
        const { data, error } = await supabase.from(this.collectionName).select("*").eq("id", id).maybeSingle();
        if (error) {
          console.warn(`Supabase findById failover (${this.collectionName}):`, error.message);
        } else if (data) {
          return data;
        }
      } catch (err: any) {
        console.warn(`Supabase findById exception (${this.collectionName}):`, err.message);
      }
    }

    const items = this.read();
    const found = items.find((item) => item.id === id);
    return found || null;
  }

  async create(data: Omit<T, "id" | "createdAt"> & { id?: string; createdAt?: string }): Promise<T> {
    const id = data.id || Math.random().toString(36).substring(2, 15);
    const createdAt = data.createdAt || new Date().toISOString();
    const newItem = {
      id,
      createdAt,
      ...data,
    } as any;

    if (supabase) {
      try {
        const { data: inserted, error } = await supabase.from(this.collectionName).insert([newItem]).select().maybeSingle();
        if (error) {
          console.warn(`Supabase create failover (${this.collectionName}):`, error.message);
        } else if (inserted) {
          return inserted;
        }
      } catch (err: any) {
        console.warn(`Supabase create exception (${this.collectionName}):`, err.message);
      }
    }

    const items = this.read();
    items.push(newItem);
    this.write(items);
    return newItem;
  }

  async findByIdAndUpdate(id: string, update: Partial<T>): Promise<T | null> {
    if (supabase) {
      try {
        const { data: updated, error } = await supabase.from(this.collectionName).update(update).eq("id", id).select().maybeSingle();
        if (error) {
          console.warn(`Supabase update failover (${this.collectionName}):`, error.message);
        } else if (updated) {
          return updated;
        }
      } catch (err: any) {
        console.warn(`Supabase update exception (${this.collectionName}):`, err.message);
      }
    }

    const items = this.read();
    const idx = items.findIndex((item) => item.id === id);
    if (idx === -1) return null;

    items[idx] = {
      ...items[idx],
      ...update,
    };
    this.write(items);
    return items[idx];
  }

  async findOneAndUpdate(query: Partial<T>, update: Partial<T>, options = { upsert: false }): Promise<T | null> {
    if (supabase) {
      try {
        let q = supabase.from(this.collectionName).select("*");
        for (const key in query) {
          q = q.eq(key, query[key]);
        }
        const { data: found, error: findError } = await q.limit(1).maybeSingle();
        if (!findError && found) {
          const { data: updated, error: updateError } = await supabase.from(this.collectionName).update(update).eq("id", found.id).select().maybeSingle();
          if (!updateError && updated) {
            return updated;
          }
        } else if (options.upsert) {
          return this.create({
            ...query,
            ...update,
          } as any);
        }
      } catch (err: any) {
        console.warn(`Supabase findOneAndUpdate exception (${this.collectionName}):`, err.message);
      }
    }

    const items = this.read();
    const found = items.find((item) => {
      for (const key in query) {
        if (item[key as keyof T] !== query[key]) {
          return false;
        }
      }
      return true;
    });

    if (found) {
      const idx = items.indexOf(found);
      items[idx] = {
        ...items[idx],
        ...update,
      };
      this.write(items);
      return items[idx];
    } else if (options.upsert) {
      return this.create({
        ...query,
        ...update,
      } as any);
    }
    return null;
  }

  async deleteOne(query: Partial<T>): Promise<{ deletedCount: number }> {
    if (supabase) {
      try {
        let q = supabase.from(this.collectionName).delete({ count: "exact" });
        for (const key in query) {
          q = q.eq(key, query[key]);
        }
        const { count, error } = await q;
        if (error) {
          console.warn(`Supabase deleteOne failover (${this.collectionName}):`, error.message);
        } else {
          return { deletedCount: count !== null ? count : 1 };
        }
      } catch (err: any) {
        console.warn(`Supabase deleteOne exception (${this.collectionName}):`, err.message);
      }
    }

    const items = this.read();
    const idx = items.findIndex((item) => {
      for (const key in query) {
        if (item[key as keyof T] !== query[key]) {
          return false;
        }
      }
      return true;
    });

    if (idx === -1) return { deletedCount: 0 };
    items.splice(idx, 1);
    this.write(items);
    return { deletedCount: 1 };
  }

  async deleteMany(query: Partial<T> = {}): Promise<{ deletedCount: number }> {
    if (supabase) {
      try {
        let q = supabase.from(this.collectionName).delete({ count: "exact" });
        for (const key in query) {
          q = q.eq(key, query[key]);
        }
        const { count, error } = await q;
        if (error) {
          console.warn(`Supabase deleteMany failover (${this.collectionName}):`, error.message);
        } else {
          return { deletedCount: count !== null ? count : 0 };
        }
      } catch (err: any) {
        console.warn(`Supabase deleteMany exception (${this.collectionName}):`, err.message);
      }
    }

    const items = this.read();
    let initialCount = items.length;
    const filtered = items.filter((item) => {
      for (const key in query) {
        if (item[key as keyof T] !== query[key]) {
          return true; // Keep
        }
      }
      return false; // Remove
    });

    this.write(filtered);
    return { deletedCount: initialCount - filtered.length };
  }
}

// Collections setup matching standard structures
export const db = {
  Users: new ClientCollection<any>("users"),
  WellnessLogs: new ClientCollection<any>("wellness_logs"),
  JournalEntries: new ClientCollection<any>("journal_entries"),
  AIInsights: new ClientCollection<any>("ai_insights"),
  ChatHistory: new ClientCollection<any>("chat_history"),
  Habits: new ClientCollection<any>("habits"),
  Recommendations: new ClientCollection<any>("recommendations"),
  CommunityPosts: new ClientCollection<any>("community_posts"),
  Analytics: new ClientCollection<any>("analytics"),
  Notifications: new ClientCollection<any>("notifications"),
  Gamification: new ClientCollection<any>("gamification"),
};
