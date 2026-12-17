/* Lazy-loaded 3D backdrop for the main menu: the detective's office, slowly orbiting. */
import { Showcase } from './World'
import { OFFICE } from './rooms/office'

export default function MenuBackdrop() {
  return <Showcase room={OFFICE} />
}
