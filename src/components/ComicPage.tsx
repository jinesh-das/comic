import React from 'react';

interface PageProps {
  image: string;
  number: number;
}

const ComicPage = React.forwardRef<HTMLDivElement, PageProps>((props, ref) => {
  return (
    <div className="bg-[#fdfaf6] overflow-hidden flex justify-center items-center relative shadow-[inset_-5px_0_15px_rgba(0,0,0,0.04)] even:shadow-[inset_5px_0_15px_rgba(0,0,0,0.04)]" ref={ref} data-density="soft">
      <img className="w-full h-full object-cover pointer-events-none sepia-[.2] contrast-[1.05] brightness-95" src={props.image} alt={`Page ${props.number}`} draggable="false" />
    </div>
  );
});

export default ComicPage;
