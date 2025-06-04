import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { TabsPage } from './tabs.page';

const routes: Routes = [
  {
    path: '', // Base path for this module (effectively /tabs from AppRoutingModule)
    component: TabsPage, // The component that holds the <ion-tabs> shell
    children: [
      {
        path: 'scan', 
        
        loadChildren: () => import('../scan/scan.module').then(m => m.ScanPageModule)
      },
      {
        path: 'search', 
        
        loadChildren: () => import('../search/search.module').then(m => m.SearchPageModule)
      },
      {
        path: 'chatbot', 
        
        loadChildren: () => import('../chatbot/chatbot.module').then(m => m.ChatbotPageModule)
      },
      {
        path: 'profile', 
        
        loadChildren: () => import('../profile/profile.module').then(m => m.ProfilePageModule)
      },
      {
        path: '', // Default child route within this tabs module
        redirectTo: 'scan', 
        pathMatch: 'full'
      },
      {
        path: 'product-detail/:id', 
        loadChildren: () => import('../product-detail/product-detail.module').then(m => m.ProductDetailPageModule)
      }
    ]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule] 
})
export class TabsPageRoutingModule {} 