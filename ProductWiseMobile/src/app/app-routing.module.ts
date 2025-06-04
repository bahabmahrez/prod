import { NgModule } from '@angular/core';
import { PreloadAllModules, RouterModule, Routes } from '@angular/router';
import { AuthGuard } from './core/guards/auth.guard'; 

const routes: Routes = [
  {
    path: 'login',
    loadChildren: () => import('./features/auth/login/login.module').then(m => m.LoginPageModule)
  },
  {
    path: 'register',
    loadChildren: () => import('./features/auth/register/register.module').then(m => m.RegisterPageModule)
  },
  {
    path: 'request-password-reset',
    loadChildren: () => import('./features/auth/request-password-reset/request-password-reset.module').then(m => m.RequestPasswordResetPageModule)
  },
  {
    path: 'reset-password', 
    loadChildren: () => import('./features/auth/reset-password/reset-password.module').then(m => m.ResetPasswordPageModule)
  },
  {
    path: 'tabs', 
    canActivate: [AuthGuard],
    loadChildren: () => import('./features/tabs/tabs.module').then(m => m.TabsPageModule)
  },
  {
    path: '', // Default path
    redirectTo: 'tabs', 
    pathMatch: 'full'
  },
  {
    path: '**', 
    redirectTo: 'tabs', 
    pathMatch: 'full'
  },
  {
    path: 'profile',
    loadChildren: () => import('./features/profile/profile.module').then( m => m.ProfilePageModule)
  },
  {
    path: 'scan',
    loadChildren: () => import('./features/scan/scan.module').then( m => m.ScanPageModule)
  },
  {
    path: 'search',
    loadChildren: () => import('./features/search/search.module').then( m => m.SearchPageModule)
  },
  {
    path: 'chatbot',
    loadChildren: () => import('./features/chatbot/chatbot.module').then( m => m.ChatbotPageModule)
  },
  {
    path: 'product-detail',
    loadChildren: () => import('./features/product-detail/product-detail.module').then( m => m.ProductDetailPageModule)
  },
  {
    path: 'my-reviews',
    loadChildren: () => import('./features/my-reviews/my-reviews.module').then( m => m.MyReviewsPageModule)
  },
  {
    path: 'request-password-reset',
    loadChildren: () => import('./features/auth/request-password-reset/request-password-reset.module').then( m => m.RequestPasswordResetPageModule)
  },
  {
    path: 'reset-password',
    loadChildren: () => import('./features/auth/reset-password/reset-password.module').then( m => m.ResetPasswordPageModule)
  }
];

@NgModule({
  imports: [
    RouterModule.forRoot(routes, { preloadingStrategy: PreloadAllModules })
  ],
  exports: [RouterModule]
})
export class AppRoutingModule {}