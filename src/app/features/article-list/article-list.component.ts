import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';

import { Article } from '../../core/models/article.model';
import { AnnotationRepository } from '../../core/services/annotation.repository';
import { ArticleRepository } from '../../core/services/article.repository';

@Component({
    selector: 'app-article-list',
    standalone: true,
    imports: [RouterLink, DatePipe],
    templateUrl: './article-list.component.html',
    styleUrl: './article-list.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ArticleListComponent implements OnInit {
    private readonly articleRepository = inject(ArticleRepository);
    private readonly annotationRepository = inject(AnnotationRepository);

    readonly articles = signal<Article[]>([]);

    ngOnInit(): void {
        this.reload();
    }

    deleteArticle(articleId: string): void {
        const isConfirmed = window.confirm('Удалить статью и все её аннотации?');
        if (!isConfirmed) {
            return;
        }

        const deleted = this.articleRepository.delete(articleId);
        if (!deleted) {
            return;
        }

        this.annotationRepository.deleteByArticleId(articleId);
        this.reload();
    }

    private reload(): void {
        this.articles.set(this.articleRepository.list());
    }
}

