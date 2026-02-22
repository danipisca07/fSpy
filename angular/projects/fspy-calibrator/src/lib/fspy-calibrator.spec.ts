import { ComponentFixture, TestBed } from '@angular/core/testing'

import { CalibratorComponent } from './fspy-calibrator'

describe('CalibratorComponent', () => {
  let component: CalibratorComponent
  let fixture: ComponentFixture<CalibratorComponent>

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CalibratorComponent]
    }).compileComponents()

    fixture = TestBed.createComponent(CalibratorComponent)
    component = fixture.componentInstance
    await fixture.whenStable()
  })

  it.skip('should create', () => {
    expect(component).toBeTruthy()
  })
})
