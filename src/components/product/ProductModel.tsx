"use client";
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useGLTF } from "@react-three/drei";
import {
  ACCESSORY_COLORS,
  GLASSES_STYLES,
  LENS_OFFSET_X,
  createGlassesGeometry,
  fitObject,
} from "@/lib/three/helpers";
import { resolveProductType } from "@/lib/product-type";
import type { GlassesCategory, Product } from "@/types/product";

interface ProductModelProps {
  product: Product;
  /** Earrings only: render one earring instead of the pair (used by the try-on, which draws one per ear). */
  single?: boolean;
}

function ProceduralGlasses({ product }: ProductModelProps): React.JSX.Element {
  const style = GLASSES_STYLES[product.category as GlassesCategory] ?? GLASSES_STYLES.round;
  const geo = useMemo(() => createGlassesGeometry(style.lens), [style.lens]);

  useEffect(() => {
    return () => {
      geo.frame.dispose();
      geo.lens.dispose();
      geo.bridge.dispose();
      geo.temple.dispose();
    };
  }, [geo]);

  const templeX = LENS_OFFSET_X + 0.38;

  return (
    <group scale={1.15}>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * LENS_OFFSET_X, 0, 0]}>
          <mesh geometry={geo.frame}>
            <meshStandardMaterial color={style.frameColor} metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh geometry={geo.lens} position={[0, 0, 0]}>
            <meshPhysicalMaterial
              color={style.lensColor}
              transparent
              opacity={style.lensOpacity}
              roughness={0.05}
              metalness={0.1}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}
      <mesh geometry={geo.bridge} position={[0, 0.12, 0]}>
        <meshStandardMaterial color={style.frameColor} metalness={0.6} roughness={0.3} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} geometry={geo.temple} position={[side * templeX, 0.12, -0.7]}>
          <meshStandardMaterial color={style.frameColor} metalness={0.6} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
}

function accessoryColor(product: Product): string {
  return ACCESSORY_COLORS[product.category] ?? "#1560f5";
}

function ProceduralHat({ product }: ProductModelProps): React.JSX.Element {
  const color = accessoryColor(product);
  const material = <meshStandardMaterial color={color} roughness={0.7} metalness={0.05} />;
  switch (product.category) {
    case "fedora":
      return (
        <group position={[0, -0.2, 0]}>
          <mesh position={[0, 0.3, 0]}>
            <cylinderGeometry args={[0.42, 0.5, 0.6, 48]} />
            {material}
          </mesh>
          <mesh>
            <cylinderGeometry args={[1, 1, 0.05, 64]} />
            {material}
          </mesh>
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.51, 0.52, 0.12, 48]} />
            <meshStandardMaterial color="#1f2937" roughness={0.5} />
          </mesh>
        </group>
      );
    case "bucket":
      return (
        <group position={[0, -0.2, 0]}>
          <mesh position={[0, 0.3, 0]}>
            <cylinderGeometry args={[0.5, 0.6, 0.6, 48]} />
            {material}
          </mesh>
          <mesh position={[0, 0.02, 0]}>
            <cylinderGeometry args={[0.9, 0.8, 0.06, 64]} />
            {material}
          </mesh>
        </group>
      );
    case "beanie":
      return (
        <group position={[0, -0.25, 0]}>
          <mesh position={[0, 0.1, 0]}>
            <sphereGeometry args={[0.7, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
            {material}
          </mesh>
          <mesh position={[0, 0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.7, 0.12, 16, 48]} />
            {material}
          </mesh>
          <mesh position={[0, 0.8, 0]}>
            <sphereGeometry args={[0.14, 16, 16]} />
            {material}
          </mesh>
        </group>
      );
    default:
      // cap
      return (
        <group position={[0, -0.15, 0]}>
          <mesh>
            <sphereGeometry args={[0.7, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
            {material}
          </mesh>
          <mesh position={[0, 0.02, 0.62]} rotation={[0.08, 0, 0]}>
            <cylinderGeometry args={[0.6, 0.6, 0.04, 48, 1, false, -Math.PI / 2, Math.PI]} />
            {material}
          </mesh>
        </group>
      );
  }
}

function ProceduralNecklace({ product }: ProductModelProps): React.JSX.Element {
  const color = accessoryColor(product);
  const gold = <meshStandardMaterial color={color} metalness={0.9} roughness={0.25} />;
  if (product.category === "choker") {
    return (
      <group rotation={[0.3, 0, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.8, 0.08, 16, 64]} />
          <meshStandardMaterial color={color} roughness={0.8} />
        </mesh>
        <mesh position={[0, 0, 0.8]}>
          <sphereGeometry args={[0.1, 16, 16]} />
          <meshStandardMaterial color="#c8a24a" metalness={0.9} roughness={0.25} />
        </mesh>
      </group>
    );
  }
  const arc = Math.PI * 1.3;
  const radius = 0.9;
  return (
    <group position={[0, 0.3, 0]}>
      <mesh rotation={[0, 0, -Math.PI / 2 - arc / 2]}>
        <torusGeometry args={[radius, 0.02, 8, 96, arc]} />
        {gold}
      </mesh>
      {product.category === "pendant" && (
        <mesh position={[0, -radius - 0.1, 0]}>
          <torusGeometry args={[0.13, 0.04, 16, 32]} />
          {gold}
        </mesh>
      )}
    </group>
  );
}

function ProceduralEarrings({ product, single }: ProductModelProps): React.JSX.Element {
  const color = accessoryColor(product);
  const metal = <meshStandardMaterial color={color} metalness={0.9} roughness={0.25} />;
  return (
    <group>
      {(single ? [0] : [-1, 1]).map((side) => (
        <group key={side} position={[side * 0.55, 0.1, 0]}>
          {product.category === "hoop" && (
            <mesh>
              <torusGeometry args={[0.38, 0.045, 16, 48]} />
              {metal}
            </mesh>
          )}
          {product.category === "stud" && (
            <mesh>
              <sphereGeometry args={[0.16, 24, 24]} />
              {metal}
            </mesh>
          )}
          {product.category === "drop" && (
            <>
              <mesh position={[0, 0.35, 0]}>
                <sphereGeometry args={[0.07, 16, 16]} />
                <meshStandardMaterial color="#c8a24a" metalness={0.9} roughness={0.25} />
              </mesh>
              <mesh position={[0, 0.1, 0]}>
                <cylinderGeometry args={[0.015, 0.015, 0.5, 8]} />
                <meshStandardMaterial color="#c8a24a" metalness={0.9} roughness={0.25} />
              </mesh>
              <mesh position={[0, -0.3, 0]} scale={[1, 1.5, 1]}>
                <sphereGeometry args={[0.17, 24, 24]} />
                <meshPhysicalMaterial color={color} roughness={0.1} metalness={0.2} clearcoat={1} />
              </mesh>
            </>
          )}
        </group>
      ))}
    </group>
  );
}

function GlbModel({ url }: { url: string }): React.JSX.Element {
  const { scene } = useGLTF(url);
  const { object, scale, offset } = useMemo(() => {
    const clone = scene.clone(true);
    const fit = fitObject(clone, 2.2);
    return { object: clone, ...fit };
  }, [scene]);

  return (
    <group position={offset} scale={scale}>
      <primitive object={object} />
    </group>
  );
}

export function ProductModel({ product, single = false }: ProductModelProps): React.JSX.Element {
  if (product.model_url) return <GlbModel url={product.model_url} />;
  switch (resolveProductType(product)) {
    case "hat":
      return <ProceduralHat product={product} />;
    case "necklace":
      return <ProceduralNecklace product={product} />;
    case "earrings":
      return <ProceduralEarrings product={product} single={single} />;
    default:
      return <ProceduralGlasses product={product} />;
  }
}
