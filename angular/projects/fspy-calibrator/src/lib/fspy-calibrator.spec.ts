import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FspyCalibrator } from './fspy-calibrator';

describe('FspyCalibrator', () => {
  let component: FspyCalibrator;
  let fixture: ComponentFixture<FspyCalibrator>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FspyCalibrator]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FspyCalibrator);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
