import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ManufacturerVerificationListComponent } from './manufacturer-verification-list.component';

describe('ManufacturerVerificationListComponent', () => {
  let component: ManufacturerVerificationListComponent;
  let fixture: ComponentFixture<ManufacturerVerificationListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ManufacturerVerificationListComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ManufacturerVerificationListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
