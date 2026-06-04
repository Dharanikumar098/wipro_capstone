/**
 * Bootstrap Icon component
 * Usage: <BI icon="pizza" size={20} className="text-orange-500" />
 * Full icon list: https://icons.getbootstrap.com/
 */
const BI = ({ icon, size = 16, className = '' }) => (
  <i
    className={`bi bi-${icon} ${className}`}
    style={{ fontSize: size }}
    aria-hidden="true"
  />
);

export default BI;

