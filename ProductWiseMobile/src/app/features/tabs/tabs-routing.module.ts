import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { TabsPage } from './tabs.page';

const routes: Routes = [
  {
    path: '', // Base path for this module (effectively /tabs from AppRoutingModule)
    component: TabsPage, // The component that holds the <ion-tabs> shell
    children: [
      {
        path: 'scan', // Route for the Scan tab
        // Points to the module of what was originally Tab1Page
        loadChildren: () => import('../scan/scan.module').then(m => m.ScanPageModule)
      },
      {
        path: 'search', // Route for the Search tab
        // Points to the module of what was originally Tab2Page
        loadChildren: () => import('../search/search.module').then(m => m.SearchPageModule)
      },
      {
        path: 'chatbot', // Route for the Chatbot tab
        // Points to the module of what was originally Tab3Page
        loadChildren: () => import('../chatbot/chatbot.module').then(m => m.ChatbotPageModule)
      },
      {
        path: 'profile', // Route for the Profile tab
        // Points to the module of the ProfilePage we generated
        loadChildren: () => import('../profile/profile.module').then(m => m.ProfilePageModule)
      },
      {
        path: '', // Default child route within this tabs module
        redirectTo: 'scan', // Default to the 'scan' tab
        pathMatch: 'full'
      },
      {
        path: 'product-detail/:id', // :id will be the scanned data or product ID
        loadChildren: () => import('../product-detail/product-detail.module').then(m => m.ProductDetailPageModule)
      }
    ]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule] // Make sure RouterModule is exported
})
export class TabsPageRoutingModule {} 