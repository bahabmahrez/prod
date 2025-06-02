import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ApplicationPendingPageComponent } from './application-pending-page.component';

describe('ApplicationPendingPageComponent', () => {
  let component: ApplicationPendingPageComponent;
  let fixture: ComponentFixture<ApplicationPendingPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ApplicationPendingPageComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ApplicationPendingPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
