// iPhone only lets a page read the compass after it calls DeviceOrientationEvent.requestPermission()
// from inside a tap. We call it from the tap that opens the Qibla screen, so no extra button is needed.

export type CompassPermission = 'granted' | 'denied' | 'not-needed' | 'needs-tap';

type PermissionFn = () => Promise<'granted' | 'denied'>;

function permissionFn(): PermissionFn | undefined {
  if (typeof window === 'undefined' || typeof window.DeviceOrientationEvent === 'undefined') return undefined;
  const fn = (window.DeviceOrientationEvent as unknown as { requestPermission?: PermissionFn }).requestPermission;
  return typeof fn === 'function' ? fn.bind(window.DeviceOrientationEvent) : undefined;
}

/** True on iPhone/iPad (Safari asks for permission); Android and desktop read the sensor freely. */
export const compassNeedsPermission = () => permissionFn() !== undefined;

let pending: Promise<CompassPermission> | null = null;

/**
 * Ask for compass access. Must be called synchronously inside a tap handler on iPhone.
 * The answer is remembered for this app session so the Qibla screen can pick it up.
 */
export function requestCompassPermission(): Promise<CompassPermission> {
  const fn = permissionFn();
  if (!fn) return Promise.resolve('not-needed');
  if (pending) return pending;
  pending = fn().then(
    (r): CompassPermission => (r === 'granted' ? 'granted' : 'denied'),
    (): CompassPermission => {
      // Called without a tap (e.g. the app reopened straight on the compass): let a later tap try again.
      pending = null;
      return 'needs-tap';
    },
  );
  return pending;
}

/** The request started by the last tap, if any. */
export const pendingCompassPermission = () => pending;
