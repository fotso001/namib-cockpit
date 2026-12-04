// Version simplifiée de react-leaflet : jsdom ne sait pas dessiner une carte.
import type { ReactNode } from 'react'

const Box = ({ children }: { children?: ReactNode }) => <div>{children}</div>

export const MapContainer = Box
export const CircleMarker = Box
export const Polyline = Box
export const Tooltip = Box
export const TileLayer = () => null
