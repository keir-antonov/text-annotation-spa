import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ReactiveFormsModule, Validators, FormBuilder } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { ArticleRepository } from '../../core/services/article.repository';

@Component({
    selector: 'app-article-editor',
    standalone: true,
    imports: [ReactiveFormsModule, RouterLink],
    templateUrl: './article-editor.component.html',
    styleUrl: './article-editor.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ArticleEditorComponent implements OnInit {
    private readonly fb = inject(FormBuilder);
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly articleRepository = inject(ArticleRepository);

    readonly articleId = signal<string | null>(null);
    readonly isEditMode = computed(() => this.articleId() !== null);
    readonly notFound = signal(false);

    readonly form = this.fb.nonNullable.group({
        title: ['', [Validators.required, Validators.maxLength(120)]],
        content: ['', [Validators.required]]
    });

    ngOnInit(): void {
        const id = this.route.snapshot.paramMap.get('id');
        this.articleId.set(id);

        if (!id) {
            return;
        }

        const article = this.articleRepository.getById(id);
        if (!article) {
            this.notFound.set(true);
            return;
        }

        this.form.setValue({
            title: article.title,
            content: article.content
        });
    }

    submit(): void {
        if (this.form.invalid) {
            this.form.markAllAsTouched();
            return;
        }

        const value = this.form.getRawValue();
        const id = this.articleId();

        if (!id) {
            const created = this.articleRepository.create(value);
            void this.router.navigate(['/articles', created.id, 'view']);
            return;
        }

        const updated = this.articleRepository.update(id, value);
        if (!updated) {
            this.notFound.set(true);
            return;
        }

        void this.router.navigate(['/articles', id, 'view']);
    }
}

