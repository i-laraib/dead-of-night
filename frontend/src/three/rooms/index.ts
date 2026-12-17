import type { LocationId, RoomId } from '../../lib/api'
import type { Room3D } from '../types'
import { HOTEL3D } from './hotel'
import { MANOR3D } from './manor'

export const ROOMS3D: Record<LocationId, Partial<Record<RoomId, Room3D>>> = {
  manor: MANOR3D,
  hotel: HOTEL3D,
}
