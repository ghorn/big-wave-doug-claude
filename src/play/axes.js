const cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
const dot=(u,v)=>u[0]*v[0]+u[1]*v[1]+u[2]*v[2];
const unit=v=>{
  const r=Math.hypot(...v);
  if(r>1e-6 && Number.isFinite(r))return [v[0]/r,v[1]/r,v[2]/r];
};

// The physical nose and right rail are columns 0 and 2 of the solver's
// rotation. The projection of that same nose and the followed outward
// normal are t and n. Only remove roundoff in the stored Float32 vectors.
export function measuredAxes(v) {
  const read=key=>[v(key+'x'),v(key+'y'),v(key+'z')];
  const origin=read('mass.q');
  const bx=unit(read('mass.f')), by=unit(read('mass.r'));
  const sx=unit(read('fr.t')), outward=unit(read('fr.n'));
  if(!origin.every(Number.isFinite) || !bx || !by || !sx || !outward)return;
  const sz=[-outward[0],-outward[1],-outward[2]];
  const sy=cross(sz,sx);
  const fore=dot(bx,sx);
  // A held heading or a projected velocity cannot replace the nose here.
  if(Math.abs(dot(bx,by))>1e-6 || Math.abs(dot(sx,sz))>1e-6 ||
     Math.abs(dot(bx,sy))>1e-6 || fore<=1e-6)return;
  const b={x:bx,y:by,z:cross(bx,by)};
  const s={x:sx,y:sy,z:sz};
  // Pitch around s_y lifts the nose. Roll around b_x drops the right
  // rail. The angle between the two up vectors mixes these rotations.
  const pitch=Math.atan2(-dot(b.x,s.z),fore);
  const roll=Math.atan2(dot(b.x,cross(s.y,b.y)),dot(s.y,b.y));
  return {origin,b,s,pitch,roll};
}
