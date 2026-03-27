import { Injectable, inject } from '@angular/core';

import { Article } from '../models/article.model';
import { LocalStorageService } from './local-storage.service';

const ARTICLES_STORAGE_KEY = 'ta_articles_v1';

@Injectable({
    providedIn: 'root'
})
export class ArticleRepository {
    private readonly storage = inject(LocalStorageService);

    list(): Article[] {
        const items = this.storage.getItem<Article[]>(ARTICLES_STORAGE_KEY) ?? [];
        return [...items].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    }

    getById(id: string): Article | null {
        return this.list().find((item) => item.id === id) ?? null;
    }

    create(input: Pick<Article, 'title' | 'content'>): Article {
        const now = new Date().toISOString();
        const created: Article = {
            id: this.generateId(),
            title: input.title.trim(),
            content: input.content,
            createdAt: now,
            updatedAt: now
        };

        const items = this.list();
        items.push(created);
        this.persist(items);
        return created;
    }

    update(id: string, patch: Pick<Article, 'title' | 'content'>): Article | null {
        const items = this.list();
        const index = items.findIndex((item) => item.id === id);
        if (index === -1) {
            return null;
        }

        const updated: Article = {
            ...items[index],
            title: patch.title.trim(),
            content: patch.content,
            updatedAt: new Date().toISOString()
        };

        items[index] = updated;
        this.persist(items);
        return updated;
    }

    delete(id: string): boolean {
        const items = this.list();
        const next = items.filter((item) => item.id !== id);
        if (next.length === items.length) {
            return false;
        }

        this.persist(next);
        return true;
    }

    private persist(items: Article[]): void {
        this.storage.setItem(ARTICLES_STORAGE_KEY, items);
    }

    private generateId(): string {
        if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
            return crypto.randomUUID();
        }

        return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    }
}

