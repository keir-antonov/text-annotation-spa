import { Injectable, inject } from '@angular/core';

import { Annotation } from '../models/annotation.model';
import { LocalStorageService } from './local-storage.service';

const ANNOTATIONS_STORAGE_KEY = 'ta_annotations_v1';

@Injectable({
    providedIn: 'root'
})
export class AnnotationRepository {
    private readonly storage = inject(LocalStorageService);

    listByArticleId(articleId: string): Annotation[] {
        return this.listAll()
            .filter((item) => item.articleId === articleId)
            .sort((a, b) => a.startOffset - b.startOffset || a.endOffset - b.endOffset);
    }

    getById(id: string): Annotation | null {
        return this.listAll().find((item) => item.id === id) ?? null;
    }

    create(input: Omit<Annotation, 'id' | 'createdAt' | 'updatedAt'>): Annotation {
        const now = new Date().toISOString();
        const created: Annotation = {
            ...input,
            id: this.generateId(),
            createdAt: now,
            updatedAt: now
        };

        const items = this.listAll();
        items.push(created);
        this.persist(items);
        return created;
    }

    update(id: string, patch: Pick<Annotation, 'color' | 'note'>): Annotation | null {
        const items = this.listAll();
        const index = items.findIndex((item) => item.id === id);
        if (index === -1) {
            return null;
        }

        const updated: Annotation = {
            ...items[index],
            color: patch.color,
            note: patch.note,
            updatedAt: new Date().toISOString()
        };

        items[index] = updated;
        this.persist(items);
        return updated;
    }

    delete(id: string): boolean {
        const items = this.listAll();
        const next = items.filter((item) => item.id !== id);
        if (next.length === items.length) {
            return false;
        }

        this.persist(next);
        return true;
    }

    deleteByArticleId(articleId: string): void {
        const items = this.listAll().filter((item) => item.articleId !== articleId);
        this.persist(items);
    }

    private listAll(): Annotation[] {
        return this.storage.getItem<Annotation[]>(ANNOTATIONS_STORAGE_KEY) ?? [];
    }

    private persist(items: Annotation[]): void {
        this.storage.setItem(ANNOTATIONS_STORAGE_KEY, items);
    }

    private generateId(): string {
        if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
            return crypto.randomUUID();
        }

        return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    }
}

