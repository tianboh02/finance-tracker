import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

type Props = { value: string; size?: number }

export default function QrCode({ value, size = 220 }: Props) {
    const [src, setSrc] = useState('')
    const [failed, setFailed] = useState(false)

    useEffect(() => {
        let live = true
        setSrc('')
        setFailed(false)
        QRCode.toDataURL(value, {
            width: size * 2,
            margin: 1,
            errorCorrectionLevel: 'M',
            color: { dark: '#17372f', light: '#ffffff' },
        })
            .then((url) => {
                if (live) setSrc(url)
            })
            .catch(() => {
                if (live) setFailed(true)
            })
        return () => {
            live = false
        }
    }, [value, size])

    return (
        <div className="mx-auto rounded-2xl bg-white p-3" style={{ width: size + 24 }}>
            {src ? (
                <img src={src} width={size} height={size} alt="QR code for the invite link" />
            ) : (
                <div className="flex items-center justify-center text-xs text-slate-400" style={{ height: size }}>
                    {failed ? "Couldn't make the QR code" : 'Making QR code…'}
                </div>
            )}
        </div>
    )
}