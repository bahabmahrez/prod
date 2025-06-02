import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ApplicationResubmitPageComponent } from './application-resubmit-page.component';

describe('ApplicationResubmitPageComponent', () => {
  let component: ApplicationResubmitPageComponent;
  let fixture: ComponentFixture<ApplicationResubmitPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ApplicationResubmitPageComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ApplicationResubmitPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
