import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';
import { ProfilePage } from './profile.page';

const routes: Routes = [
  { path: '', component: ProfilePage },
  { path: 'my-reviews', loadChildren: () => import('../my-reviews/my-reviews.module').then(m => m.MyReviewsPageModule) }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ProfilePageRoutingModule {}