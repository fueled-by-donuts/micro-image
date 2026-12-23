//! Compiles shim.c and links the libvips sharp installs, so both servers run the same
//! library. `SHARP_MODULES` points at another `node_modules/@img`.
use std::{env, fs, path::PathBuf};

fn main() {
    let modules = env::var("SHARP_MODULES")
        .map(PathBuf::from)
        .unwrap_or_else(|_| {
            PathBuf::from(env::var("CARGO_MANIFEST_DIR").unwrap()).join("../../node_modules/@img")
        });
    let arch = match env::var("CARGO_CFG_TARGET_ARCH").unwrap().as_str() {
        "x86_64" => "x64",
        "aarch64" => "arm64",
        other => panic!("sharp ships no libvips for {other}"),
    };
    let os = match (
        env::var("CARGO_CFG_TARGET_OS").unwrap(),
        env::var("CARGO_CFG_TARGET_ENV"),
    ) {
        (os, _) if os == "macos" => "darwin",
        (_, Ok(libc)) if libc == "musl" => "linuxmusl",
        _ => "linux",
    };
    let lib = modules
        .join(format!("sharp-libvips-{os}-{arch}/lib"))
        .canonicalize()
        .expect("sharp's libvips is missing: run `npm ci` at the repository root");
    let include = modules.join("sharp-libvips-dev/include");
    let library = fs::read_dir(&lib)
        .unwrap()
        .map(|entry| entry.unwrap().path())
        .find(|path| {
            path.file_name()
                .unwrap()
                .to_string_lossy()
                .starts_with("libvips-cpp")
        })
        .expect("no libvips-cpp in sharp's libvips package");

    cc::Build::new()
        .file("shim.c")
        .include(&include)
        .include(include.join("glib-2.0"))
        .include(lib.join("glib-2.0/include"))
        .flag("-Wall")
        .opt_level(2)
        .compile("shim");
    println!("cargo:rustc-link-arg={}", library.display());
    println!("cargo:rustc-link-arg=-Wl,-rpath,{}", lib.display());
    println!("cargo:rerun-if-changed=shim.c");
    println!("cargo:rerun-if-env-changed=SHARP_MODULES");
}
