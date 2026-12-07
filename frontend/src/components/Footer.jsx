import './Footer.css'

export default function Footer() {
  return (
    <footer className="footer">
      <p>
        &copy; {new Date().getFullYear()} ProLance: A Freelance Marketplace for Students
      </p>
    </footer>
  )
}
