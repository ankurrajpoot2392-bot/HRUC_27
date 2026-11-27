import React from 'react';
import { Link } from 'react-router-dom';

interface Props { product?: string; }

const HrucBrand: React.FC<Props> = ({ product = 'Temporary Staffing' }) => (
  <Link
    to="/applications"
    aria-label="Go to application dashboard"
    draggable={false}
    className="inline-flex cursor-pointer select-none caret-transparent items-center gap-[inherit] rounded-sm text-inherit no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
  >
    <div className="hruc-symbol" aria-label="HRUC logo">
      <svg viewBox="0 0 125 141" role="img" aria-hidden="true">
        <image href={`${import.meta.env.BASE_URL}hruc-symbol.svg`} width="125" height="141" />
      </svg>
    </div>
    <div className="hruc-copy">
      <div className="hruc-word">HRUC</div>
      <div className="hruc-name">Harrow, Richmond &amp; Uxbridge Colleges</div>
      <div className="hruc-product">{product}</div>
    </div>
  </Link>
);

export default HrucBrand;
