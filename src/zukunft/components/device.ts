/** Hat jemand am Gerät „Bewegung reduzieren“ eingeschaltet? Dann springt die App, statt zu animieren. */
export const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

/** Wird mit dem Finger bedient (Handy, Tablet)? Dann heißt es „Wischen“ statt „Scrollen“. */
export const coarse = () => window.matchMedia?.('(pointer: coarse)').matches ?? false
