import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <div className="home-container">
      <div className="title-group">
        <div className="hero-title-main">broken</div>
        <div style={{ fontFamily: 'Lora, serif', fontSize: '1rem', letterSpacing: '4px', margin: '20px 0', opacity: 0.7}}>BUT</div>
        <div className="hero-title-cursive">beautiful</div>
      </div>
      
      <div className="hero-subtitle">
        some pieces don't fit...<br/>
        but they still make the story.
      </div>
      
      <Link to="/read" className="subtle-button">
        Read the Story
      </Link>
    </div>
  );
}
