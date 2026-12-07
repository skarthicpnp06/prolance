import { fileUrl, formatTime } from '../utils/helpers'
import './ChatBubble.css'

function Ticks({ status }) {
  if (status === 'SEEN') return <span className="ticks seen">{'\u2713\u2713'}</span>
  if (status === 'DELIVERED') return <span className="ticks">{'\u2713\u2713'}</span>
  return <span className="ticks">{'\u2713'}</span>
}

export default function ChatBubble({ message, isMine }) {
  const hasFile = !!message.attachmentUrl
  const isImage = hasFile && (message.attachmentType || '').startsWith('image')

  return (
    <div className={isMine ? 'bubble-row mine' : 'bubble-row'}>
      <div className={isMine ? 'bubble bubble-mine' : 'bubble bubble-other'}>
        {hasFile && isImage && (
          <a href={fileUrl(message.attachmentUrl)} target="_blank" rel="noreferrer">
            <img
              className="bubble-image"
              src={fileUrl(message.attachmentUrl)}
              alt={message.attachmentName || 'attachment'}
            />
          </a>
        )}

        {hasFile && !isImage && (
          <a
            className="bubble-file"
            href={fileUrl(message.attachmentUrl)}
            target="_blank"
            rel="noreferrer"
          >
            {'\uD83D\uDCCE'} {message.attachmentName || 'Download file'}
          </a>
        )}

        {message.content && <p className="bubble-text">{message.content}</p>}

        <div className="bubble-meta">
          <span>{formatTime(message.timestamp)}</span>
          {isMine && <Ticks status={message.status} />}
        </div>
      </div>
    </div>
  )
}


