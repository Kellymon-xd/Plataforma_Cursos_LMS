import {Layers3} from 'lucide-react';

export default function Brand({small=false}){
  return <div className={'brand '+(small?'brand-small':'')}>
    <div className="brand-logo"><Layers3 size={23} strokeWidth={2.5}/></div>
    <div className="brand-copy"><strong>Aula<span>Nexo</span></strong><small>Aprende. Crece. Conecta.</small></div>
  </div>;
}

