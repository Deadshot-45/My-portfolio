import { ImageResponse } from 'next/og';

export const size = {
  width: 32,
  height: 32,
};
export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#09090b',
          borderRadius: '7px',
          border: '1px solid rgba(155, 243, 90, 0.35)',
          color: '#9bf35a',
          fontSize: 15,
          fontWeight: 700,
          letterSpacing: '-0.05em',
        }}
      >
        MS
      </div>
    ),
    { ...size }
  );
}
