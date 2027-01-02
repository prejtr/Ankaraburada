#!/bin/bash
# Model, hareket ve dokuları build/ altına indirir
set -e; cd "$(dirname "$0")"; mkdir -p build/{ch,an,car}; K=${K:-$(mktemp -d)}; export RB=$K/rb; H=$PWD
git clone -q --depth 1 --filter=blob:none --no-checkout https://github.com/microsoft/Microsoft-Rocketbox "$RB"; cd "$RB"
for a in Male_Adult_02 Male_Adult_04 Male_Adult_10 Male_Adult_12 Female_Adult_09 Female_Adult_14 Female_Adult_15; do git ls-tree -r HEAD --name-only | grep "^Assets/Avatars/Adults/$a/" | grep -E 'Export/[^/]*[0-9]\.fbx$|(color|normal)\.tga$'; done | xargs git checkout -q HEAD --
git ls-tree -r HEAD --name-only | grep -E 'motextr_(xy|static)/(m_walk_neutral|m_walk_neutral_01|m_walk_fast_01|f_walk_neutral|f_walk_neutral_01|m_idle_angry_02|m_gestic_shrug_01|m_idle_neutral_01|f_gestic_laugh_loud|m_gestic_laugh_loud)\.max\.fbx' | xargs git checkout -q HEAD --
cp Assets/Avatars/*/*/Export/*.fbx "$H/build/ch/"; cp Assets/Animations/*/*.fbx "$H/build/an/"
git clone -q --depth 1 --filter=blob:none --no-checkout https://github.com/osrf/gazebo_models "$K/gz"; cd "$K/gz"; git checkout -q HEAD -- hatchback suv bus prius_hybrid
cp hatchback/meshes/hatchback.obj suv/meshes/suv.obj bus/meshes/bus.obj "$H/build/car/"; cp prius_hybrid/meshes/Hybrid.obj "$H/build/car/prius_hybrid.obj"; for c in hatchback suv bus prius_hybrid; do cp $c/materials/textures/* "$H/build/car/"; done
cd "$H"; python3 tga.py; python3 doku.py; (cd build && npm pack -s three@0.170.0 && tar xzf three-0.170.0.tgz && cp package/build/three.module.js . && cp -r package/examples/jsm .)
