import { ChangeDetectionStrategy, Component, ElementRef, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { ReactiveFormsModule, Validators, FormBuilder } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { Annotation } from '../../core/models/annotation.model';
import { Article } from '../../core/models/article.model';
import { AnnotationRepository } from '../../core/services/annotation.repository';
import { ArticleRepository } from '../../core/services/article.repository';
import { getTextOffset, normalizeSelectionOffsets } from '../../shared/utils/selection.util';

type TextSegment =
    | { type: 'plain'; text: string }
    | { type: 'highlight'; text: string; annotation: Annotation };

@Component({
    selector: 'app-article-viewer',
    standalone: true,
    imports: [ReactiveFormsModule, RouterLink],
    templateUrl: './article-viewer.component.html',
    styleUrl: './article-viewer.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ArticleViewerComponent implements OnInit {
    private readonly fb = inject(FormBuilder);
    private readonly route = inject(ActivatedRoute);
    private readonly articleRepository = inject(ArticleRepository);
    private readonly annotationRepository = inject(AnnotationRepository);

    @ViewChild('contentRef', { static: false })
    contentRef?: ElementRef<HTMLElement>;

    readonly article = signal<Article | null>(null);
    readonly annotations = signal<Annotation[]>([]);
    readonly notFound = signal(false);

    readonly selectedRange = signal<{ start: number; end: number; text: string } | null>(null);
    readonly editingAnnotationId = signal<string | null>(null);

    readonly tooltip = signal<{ visible: boolean; text: string; x: number; y: number }>({
        visible: false,
        text: '',
        x: 0,
        y: 0
    });

    readonly annotationForm = this.fb.nonNullable.group({
        color: ['#ffcc00', [Validators.required]],
        note: ['', [Validators.required, Validators.maxLength(500)]]
    });

    readonly segments = computed(() => {
        const currentArticle = this.article();
        if (!currentArticle) {
            return [] as TextSegment[];
        }

        return this.buildSegments(currentArticle.content, this.annotations());
    });

    ngOnInit(): void {
        const articleId = this.route.snapshot.paramMap.get('id');
        if (!articleId) {
            this.notFound.set(true);
            return;
        }

        const article = this.articleRepository.getById(articleId);
        if (!article) {
            this.notFound.set(true);
            return;
        }

        this.article.set(article);
        this.annotations.set(this.annotationRepository.listByArticleId(articleId));
    }

    onTextMouseUp(): void {
        const container = this.contentRef?.nativeElement;
        if (!container) {
            return;
        }

        const selection = window.getSelection();
        if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
            this.selectedRange.set(null);
            this.editingAnnotationId.set(null);
            return;
        }

        const range = selection.getRangeAt(0);
        if (!container.contains(range.startContainer) || !container.contains(range.endContainer)) {
            return;
        }

        const start = getTextOffset(container, range.startContainer, range.startOffset);
        const end = getTextOffset(container, range.endContainer, range.endOffset);
        const normalized = normalizeSelectionOffsets(start, end);
        const selectedText = selection.toString();

        if (!selectedText.trim() || normalized.start === normalized.end) {
            this.selectedRange.set(null);
            return;
        }

        this.selectedRange.set({
            start: normalized.start,
            end: normalized.end,
            text: selectedText
        });
        this.editingAnnotationId.set(null);
        this.annotationForm.reset({ color: '#ffcc00', note: '' });
    }

    saveAnnotation(): void {
        if (this.annotationForm.invalid) {
            this.annotationForm.markAllAsTouched();
            return;
        }

        const currentArticle = this.article();
        const selected = this.selectedRange();
        if (!currentArticle || !selected) {
            return;
        }

        const value = this.annotationForm.getRawValue();
        const editingId = this.editingAnnotationId();

        if (editingId) {
            this.annotationRepository.update(editingId, {
                color: value.color,
                note: value.note.trim()
            });
        } else {
            this.annotationRepository.create({
                articleId: currentArticle.id,
                color: value.color,
                note: value.note.trim(),
                startOffset: selected.start,
                endOffset: selected.end,
                selectedText: selected.text
            });
        }

        this.annotations.set(this.annotationRepository.listByArticleId(currentArticle.id));
        this.selectedRange.set(null);
        this.editingAnnotationId.set(null);
        this.annotationForm.reset({ color: '#ffcc00', note: '' });
        window.getSelection()?.removeAllRanges();
    }

    startEdit(annotation: Annotation): void {
        this.editingAnnotationId.set(annotation.id);
        this.selectedRange.set({
            start: annotation.startOffset,
            end: annotation.endOffset,
            text: annotation.selectedText
        });
        this.annotationForm.reset({
            color: annotation.color,
            note: annotation.note
        });
    }

    deleteAnnotation(annotationId: string): void {
        const currentArticle = this.article();
        if (!currentArticle) {
            return;
        }

        this.annotationRepository.delete(annotationId);
        this.annotations.set(this.annotationRepository.listByArticleId(currentArticle.id));

        if (this.editingAnnotationId() === annotationId) {
            this.editingAnnotationId.set(null);
            this.selectedRange.set(null);
            this.annotationForm.reset({ color: '#ffcc00', note: '' });
        }
    }

    showTooltip(event: MouseEvent, annotation: Annotation): void {
        this.tooltip.set({
            visible: true,
            text: annotation.note,
            x: event.clientX + 12,
            y: event.clientY + 12
        });
    }

    moveTooltip(event: MouseEvent): void {
        const current = this.tooltip();
        if (!current.visible) {
            return;
        }

        this.tooltip.set({
            ...current,
            x: event.clientX + 12,
            y: event.clientY + 12
        });
    }

    hideTooltip(): void {
        this.tooltip.set({ visible: false, text: '', x: 0, y: 0 });
    }

    private buildSegments(content: string, source: Annotation[]): TextSegment[] {
        const segments: TextSegment[] = [];
        const validAnnotations = source
            .filter((item) => item.startOffset >= 0 && item.endOffset <= content.length && item.startOffset < item.endOffset)
            .filter((item) => content.slice(item.startOffset, item.endOffset) === item.selectedText)
            .sort((a, b) => a.startOffset - b.startOffset || a.endOffset - b.endOffset);

        let cursor = 0;

        for (const annotation of validAnnotations) {
            if (annotation.startOffset < cursor) {
                continue;
            }

            if (cursor < annotation.startOffset) {
                segments.push({
                    type: 'plain',
                    text: content.slice(cursor, annotation.startOffset)
                });
            }

            segments.push({
                type: 'highlight',
                text: content.slice(annotation.startOffset, annotation.endOffset),
                annotation
            });

            cursor = annotation.endOffset;
        }

        if (cursor < content.length) {
            segments.push({ type: 'plain', text: content.slice(cursor) });
        }

        return segments;
    }
}

