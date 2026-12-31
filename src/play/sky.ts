// The weather the player may pick. Only what is seen: the engine's own setSky(), never a wave or the wind. 'as' leaves the place as it was made. The time of day is src/hour.js, which goes on top of it.
const BLUE = { zenith: [0.05, 0.155, 0.42], horizon: [0.24, 0.38, 0.58], sun: [1, 0.93, 0.82] };
export interface Weather { zenith?: number[]; horizon?: number[]; sun?: number[]; haze?: number; cloud?: number }
export const WEATHER: Record<string, [name: string, sky: Weather]> = { as: ['As it is', {}], clear: ['Clear', { ...BLUE, haze: 0.12, cloud: 0.08 }], clouds: ['Clouds', { ...BLUE, haze: 0.25, cloud: 0.58 }], grey: ['Grey', { zenith: [0.195, 0.235, 0.3], horizon: [0.225, 0.27, 0.345], sun: [0.92, 0.92, 0.92], haze: 0.8, cloud: 0.72 }] };
