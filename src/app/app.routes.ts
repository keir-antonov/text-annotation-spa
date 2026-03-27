import { Routes } from '@angular/router';

export const routes: Routes = [
    {
        path: '',
        pathMatch: 'full',
        redirectTo: 'articles'
    },
    {
        path: 'articles',
        loadComponent: () => import('./features/article-list/article-list.component').then((m) => m.ArticleListComponent)
    },
    {
        path: 'articles/new',
        loadComponent: () => import('./features/article-editor/article-editor.component').then((m) => m.ArticleEditorComponent)
    },
    {
        path: 'articles/:id/edit',
        loadComponent: () => import('./features/article-editor/article-editor.component').then((m) => m.ArticleEditorComponent)
    },
    {
        path: 'articles/:id/view',
        loadComponent: () => import('./features/article-viewer/article-viewer.component').then((m) => m.ArticleViewerComponent)
    },
    {
        path: '**',
        redirectTo: 'articles'
    }
];
