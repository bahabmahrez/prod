import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ManufacturerVerificationDetailComponent } from './manufacturer-verification-detail.component';

describe('ManufacturerVerificationDetailComponent', () => {
  let component: ManufacturerVerificationDetailComponent;
  let fixture: ComponentFixture<ManufacturerVerificationDetailComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ManufacturerVerificationDetailComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ManufacturerVerificationDetailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
