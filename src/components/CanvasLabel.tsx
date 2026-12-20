import type { ComponentProps } from 'react';
import { useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';

// Keep the label root on one host while the canvas event target connects and disconnects.
export default function CanvasLabel(props: ComponentProps<typeof Html>) {
  const host = useThree((s) => s.gl.domElement.parentElement);
  return host ? <Html {...props} portal={{ current: host }} /> : null;
}
