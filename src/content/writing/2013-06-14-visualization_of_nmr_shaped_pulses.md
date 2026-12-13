---
title: "Visualization of NMR Shaped Pulses: Fun with Javascript Animation"
date: 2013-06-14
slug: "visualization_of_nmr_shaped_pulses"
summary: "This IPython notebook builds on the previous blog post which described how to simulate and plot the result of a shaped pulse on magnetization in an NMR experiment. For the purpose of…"
tags: ["science", "python"]
notebook: "NMRShapedPulseAnimation.ipynb"
---

This IPython notebook builds on the previous [blog post](https://modernscientist.com/posts/2013/2013-06-09-simulation_of_nmr_shaped_pulses/) which described how to simulate and plot the result of a shaped pulse on magnetization in an NMR experiment. For the purpose of teaching[^fun], it can also be useful to visualize the effect of this pulse on the magnetization at each discrete time step of the pulse.

Visualizing the time-dependent course of magnetization requires the [javascript viewer](https://github.com/jakevdp/JSAnimation) developed by Jake Vanderplas described [here](http://jakevdp.github.io/blog/2013/05/19/a-javascript-viewer-for-matplotlib-animations/) and further demonstrated [here](http://jakevdp.github.io/blog/2013/05/28/a-simple-animation-the-magic-triangle/). This library has to be installed somewhere in the path searched by Python. NymPy and Matplotlib are also required.

---------

```python
try:
    from JSAnimation.IPython_display import display_animation
except:
    # clone repo if necessary and load from current directory
    ! git clone git@github.com:jakevdp/JSAnimation.git tmp
    ! mv tmp/JSAnimation . && rm -rf tmp

import matplotlib as mpl
from matplotlib.animation import FuncAnimation
%matplotlib inline
```

The steps required to created the Reburp shaped pulse and calculate its propagator have been described in the aforementioned post and are available in the downloadable and static version of this notebook linked to below. Thus, I have jumped directly to the data visualization.

```python
xyzdata = pulseprop_pulse_steps(relativeomega, pulseShapeInten, 
                                pulseShapePhase, gammaB1max, nu1maxdt, 
                                vectorComponent, n_pulse, n_freq)
```

The entire frequency range and number of pulse steps are needed for the first graph below, but they will make the animation too large if all are used. So let's reduce them to a smaller set sampled at regular intervals.

```python
freq_skip = 50 
pulse_skip = 10
xyzdata_S = xyzdata[:, ::freq_skip, ::pulse_skip]
relativeomega_S = relativeomega[::freq_skip]
```

## Setup Plot Elements for Animating Vectors in a Spherical Axis
A colormap can help visualize a range of data plotted simultaneously in Matplotlib. For the animation, it would be useful to use this colormap as a way to indicate which frequencies are at the limit or outside of the bandwidth of the shaped pulse. This can be accomplished using a [custom colormap](http://matplotlib.org/examples/pylab_examples/custom_cmap.html) which is then [mapped](http://stackoverflow.com/questions/8931268/using-colormaps-to-set-color-of-line-in-matplotlib) to the resonance offset range.

```python
from matplotlib.colors import LinearSegmentedColormap, Normalize
from matplotlib.cm import ScalarMappable

def omega_colors(relativeomega):
    # First create the colormap where extremes are red, middle is blue
    cdict = {'red':   ((0.0,  1.0, 1.0),
                       (0.35, 0.0, 0.0),
                       (0.65, 0.0, 0.0),
                       (1.0,  1.0, 1.0)),
             'green': ((0.0, 0.0, 0.0),
                       (1.0, 0.0, 0.0)),
             'blue':  ((0.0,  0.0, 0.0),
                       (0.35, 1.0, 1.0),
                       (0.65, 1.0, 1.0),
                       (1.0,  0.0, 0.0)) }
    rbr = LinearSegmentedColormap('RedBlueRed', cdict)
    
    # Normalize the colormap to the extremes of the frequency range
    cnorm = Normalize(vmin=np.min(relativeomega), vmax=np.max(relativeomega))
    
    # Generate a blended map over the entire frequency range
    # Then get colors for each offset value
    scalarMap = ScalarMappable(norm=cnorm, cmap=rbr)
    colorList = [scalarMap.to_rgba(x) for x in relativeomega]
    
    return colorList, scalarMap
```

The colormap can be plotted on its own to see how the colors match up with the frequency range.

```python
colorList, scalarMap = omega_colors(relativeomega)

plt.figure(figsize=(8,1))
ax1 = plt.subplot(111)
cb = mpl.colorbar.ColorbarBase(ax1, cmap=scalarMap.cmap, 
                               norm=scalarMap.norm, orientation='horizontal')
cb.set_label('Offset (Hz)')
```

![Notebook figure 1](/images/notebooks/visualization_of_nmr_shaped_pulses-1.png)

The colormap can also be used to visualize the frequencies that will be animated on a two-dimensional plot of the net effect of the shaped pulse on the magnetization.

```python
fig = plt.figure()

ax = plt.subplot(111)
ax.plot(relativeomega,xyzdata[0,:,-1],color=(0.8,0.8,0.8,1.0),\
        label='Mx',linewidth=3.0)
ax.plot(relativeomega,xyzdata[1,:,-1],color=(0.4,0.4,0.4,1.0),\
        label='My',linewidth=3.0)
ax.plot(relativeomega,xyzdata[2,:,-1],color=(0.0,0.0,0.0,1.0),\
        label='Mz',linewidth=3.0)
ax.set_xlabel('Omega (Hz)')
ax.set_ylabel('Relative Intensity')
ax.set_xlim(1.1*offset)
ax.set_ylim(-1.1,1.1)
ax.legend()

# Generate the color list using the above function to visualize the frequencies used
# The scalarMap will be used in the animation plot
colorList, scalarMap = omega_colors(relativeomega_S)
for x in range(len(relativeomega_S)):
    ax.plot([relativeomega_S[x],relativeomega_S[x]],[-1.1,1.1],color=colorList[x])
```

![Notebook figure 2](/images/notebooks/visualization_of_nmr_shaped_pulses-2.png)

Matplotlib doesn't have a specific type of three-dimensional axes for plotting vectors on a sphere, so I created a function that will setup one to my liking. Because Matplotlib's text annotation function does not work with three-dimensional axes, a transformation has to be made to calculate the two-dimensional position based on perspective. I am continually amazed by the power of [transformations](http://wiki.scipy.org/Cookbook/Matplotlib/Transformations) in Matplotlib, and they're worth learning more about.

```python
from mpl_toolkits.mplot3d import Axes3D, proj3d
from mpl_toolkits.mplot3d import proj3d

def circular_axes(fig, title='', elev=20, azim=30):
    # Create a 3D figure
    ax = fig.gca(projection='3d')
    
    # Draw axes lines
    ax.plot([-1,1], [0,0], [0,0], 'gray')
    ax.plot([0,0], [-1,1], [0,0], 'gray')
    ax.plot([0,0], [0,0], [-1,1], 'gray')
    
    # Draw a gray circle in xy-plane
    npoints = 100
    ang = np.linspace(0,2*np.pi,npoints)
    xcir = np.cos(ang)
    ycir = np.sin(ang)
    zcir = np.zeros((npoints,))
    ax.plot(xcir,ycir,zcir,'gray')
    # Uncomment to draw circular axes limits for other planes
    #ax.plot(zcir,xcir,ycir,'gray') # Circular permutations!
    #ax.plot(ycir,zcir,xcir,'gray')
    
    # Hide the gray background and set perspective
    ax.set_axis_off()
    ax.view_init(elev,azim)
    
    # Can't use axis_label commands because they will label in the wrong spot
    # Annotation commands only work on 2D plots, but can use in 3D plots if
    # the 2D projection is calculated
    xs_x, ys_x, _ = proj3d.proj_transform(1, 0,0, ax.get_proj())
    xs_y, ys_y, _ = proj3d.proj_transform(0, 1,0, ax.get_proj())
    xs_z, ys_z, _ = proj3d.proj_transform(0, 0,1, ax.get_proj())
    xs_t, ys_t, _ = proj3d.proj_transform(0.5, -1.0, 1, ax.get_proj())
    
    # Label the axes with the calculated 2D points
    ax.annotate('X', xy=(xs_x,ys_x), xycoords='data', xytext=(-12,-10),
                textcoords='offset points', fontweight='bold', label='xaxis')
    ax.annotate('Y', xy=(xs_y,ys_y), xycoords='data', xytext=(10,-10),
                textcoords='offset points', fontweight='bold', label='yaxis')
    ax.annotate('Z', xy=(xs_z,ys_z), xycoords='data', xytext=(8,8),
                textcoords='offset points', fontweight='bold', label='zaxis')
    ax.annotate(title, xy=(xs_t,ys_t), xycoords='data', xytext=(-10,8),
                textcoords='offset points', fontweight='bold', label='title')
    
    return ax
```

Let's see what these axes look like.

```python
f = plt.figure()
f.set_facecolor((1.0, 1.0, 1.0, 1.0))
ax = circular_axes(f, 'My Fancy Axes')
```

![Notebook figure 3](/images/notebooks/visualization_of_nmr_shaped_pulses-3.png)

For vectors plotted on a sphere, I prefer the aesthetic of arrows to simple lines. This is an adaptation of a [class](http://stackoverflow.com/questions/11140163/python-matplotlib-plotting-a-3d-cube-a-sphere-and-a-vector) written to plot arrows on three-dimensional axes. I added a subroutine for updating the position of an existing arrow as well as a way to create a figure legend for the arrows if desired.

```python
from matplotlib.patches import FancyArrowPatch

class Arrow3D(FancyArrowPatch):
    def __init__(self, xs, ys, zs, *args, **kwargs):
        FancyArrowPatch.__init__(self, (0,0), (0,0), *args, **kwargs)
        self._verts3d = xs, ys, zs
        # Probably a cleaner way to save kwargs...
        self._label = '_nolegend_'
        if 'label' in kwargs.keys():
            self._label = kwargs['label']
        self._color = 'black'
        if 'color' in kwargs.keys():
            self._color = kwargs['color']
        # Add invisible line for legend
        ax = plt.gca() # Prefer to update in 'draw' but it doesn't work
        ax.plot3D([0,0], [0,0], [0,0], 
                  linewidth=1.0, label=self._label, color=self._color)

    def draw(self, renderer):
        xs3d, ys3d, zs3d = self._verts3d
        xs, ys, zs = proj3d.proj_transform(xs3d, ys3d, zs3d, renderer.M)
        self.set_positions((xs[0],ys[0]), (xs[1],ys[1]))
        FancyArrowPatch.draw(self, renderer)
    
    # This will update the arrow position
    def set_data3d(self, xs3d, ys3d, zs3d):
        ax = self.axes
        rendererM = ax.get_proj()
        xs, ys, zs = proj3d.proj_transform(xs3d, ys3d, zs3d, rendererM)
        self._verts3d = xs3d, ys3d, zs3d
        self.set_positions((xs[0], ys[0]), (xs[1], ys[1]))
```

Let's see what this looks like with a single arrow drawn.

```python
f = plt.figure()
f.set_facecolor((1.0, 1.0, 1.0, 1.0))
ax = circular_axes(f,'Axes and Arrow')
arrow = Arrow3D([0,0], [0,0], [0,1] ,mutation_scale=20, lw=3.0, \
                    arrowstyle='-|>', color='red', label='My Arrow')
ax.add_artist(arrow)
_ = ax.legend()
```

![Notebook figure 4](/images/notebooks/visualization_of_nmr_shaped_pulses-4.png)

The last function to declare is for the animation itself--the position of the arrows needs to be updated with each time step. Additionally, it would be nice to be able to rotate the axes at various times. Note that the rotation must be performed before moving the arrows because the position of the arrows is calculated from their projection onto the two-dimensional figure containing the axes.

```python
def update_pos(time, data, arrowList, elevL, azimL):
    elev = elevL[time]
    azim = azimL[time]
    xyz = data[:,:,time]
    
    # Rotate the axis
    ax = arrowList[0].axes
    ax.view_init(elev,azim)
    
    # Move the axis labels with the axis
    ## First get the new projected position
    xs_x, ys_x, _ = proj3d.proj_transform(1,0,0, ax.get_proj())
    xs_y, ys_y, _ = proj3d.proj_transform(0,1,0, ax.get_proj())
    xs_z, ys_z, _ = proj3d.proj_transform(0,0,1, ax.get_proj())
    ## Find the axis labels
    annList = np.array([x for x in ax.get_children() if type(x)==mpl.text.Annotation])
    labList = np.array([x.get_label() for x in annList])
    xaxLab = annList[np.argwhere(labList=='xaxis')[0][0]]
    yaxLab = annList[np.argwhere(labList=='yaxis')[0][0]]
    zaxLab = annList[np.argwhere(labList=='zaxis')[0][0]]
    ## And move them
    xaxLab.xy = (xs_x,ys_x)
    yaxLab.xy = (xs_y,ys_y)
    zaxLab.xy = (xs_z,ys_z)
    
    # Move the arrows
    for x in range(len(arrowList)):
        arrowList[x].set_data3d([0, xyz[0,x]], [0,xyz[1,x]], [0,xyz[2,x]])
```

Now we're ready to create the animation.

```python
fig = plt.figure()

# Create the fancy spherical axes
elev = 20
azim = 30
ax = circular_axes(fig,'Reburp Pulse', elev, azim)

# Set the starting position of all the arrows
arrowList = []
for x in range(len(relativeomega_S)):
    arrow = Arrow3D([0,0], [0,0], [0,1], mutation_scale=20, lw=2.0, 
                    arrowstyle='-|>', color=colorList[x], label='%.0f Hz'%relativeomega_S[x])
    arrowList.append(arrow)
    ax.add_artist(arrow)

# Option 1: show a colorbar
colorList, scalarMap = omega_colors(relativeomega_S)
scalarMap._A = []
cbar = fig.colorbar(scalarMap, shrink=.6, aspect=10)
cbar.ax.set_yticklabels(['%5.0f Hz'%x for x in relativeomega_S])
# Option 2: show a simple legend
# ax.legend()

# Setup the axis rotation
fpad = 20 # number of frames to pad at the start and finish
mpad = 10 # number of frames to pad in the middle
arotation = np.mod(np.linspace(0, 620., 60) + azim, 360) # azimuthal rotation
apad = len(arotation) # number of frames to pad for azimuthal rotation

# Calculate elevation and azimuthal angles at each time step
azimL = np.tile((azim,), fpad+xyzdata_S.shape[2]+mpad)
azimL = np.append(azimL, arotation)
azimL = np.append(azimL, np.tile((azim,), fpad))
elevL = np.tile((elev,), fpad+xyzdata_S.shape[2]+mpad+apad+fpad)

# Pad the data with starting and finishing values
xyzdata_beg = np.tile(xyzdata_S[:,:,0][:,:,np.newaxis], (1,1,fpad))
xyzdata_end = np.tile(xyzdata_S[:,:,-1][:,:,np.newaxis], (1,1,mpad+apad+fpad))
xyzdata_pad = np.append(xyzdata_beg, xyzdata_S, axis=-1)
xyzdata_pad = np.append(xyzdata_pad, xyzdata_end, axis=-1)

# Do the animation!
anim = FuncAnimation(fig,update_pos, frames=xyzdata_pad.shape[2], 
                     fargs=(xyzdata_pad, arrowList, elevL, azimL), interval=50)
display_animation(anim,default_mode='once')
```

<div class="nb-animation">
<div class="animation" align="center">
    <img id="_anim_imgBPSIWHUYGHJWNNVL" src="/images/notebooks/nmr-pulse-poster.webp" width="432" height="288" decoding="async" alt="NMR Reburp shaped pulse magnetization trajectory animation">
    <br>
    <input id="_anim_sliderBPSIWHUYGHJWNNVL" type="range" style="width:350px;max-width:100%" name="points" min="0" max="209" step="1" value="0" aria-label="Animation frame" oninput="animBPSIWHUYGHJWNNVL.set_frame(parseInt(this.value, 10));" onchange="animBPSIWHUYGHJWNNVL.set_frame(parseInt(this.value, 10));">
    <br>
    <button type="button" title="Slower" aria-label="Slower" onclick="animBPSIWHUYGHJWNNVL.slower()">&#8211;</button>
    <button type="button" title="First frame" aria-label="First frame" onclick="animBPSIWHUYGHJWNNVL.first_frame()"><img class="anim_icon" alt="" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAQAAAAngNWGAAAAAXNSR0IArs4c6QAAAAJiS0dEAP+Hj8y/AAAACXBIWXMAAAsTAAALEwEAmpwYAAAAB3RJTUUH3QURCAgaeZk4EQAAASlJREFUKM/dkj9LQnEUhp9zr3bpj1uBcKGiJWxzLWivKAIRjIhcCqcgqJbKRagPICiVSVEuNTu0tLYGUg4tkRGUdxLJ0u79Ndxr5FfwTO/L+xzO4XCgO+v2T70AFU+/A/Dhmlzg6Pr0DKAMwOH4zQxAAbAkv2xNeF2RoQUVc1ytgttXUbWVdN1dOPE8pz4j4APQsdFtKA0WY6vpKjqvVciHnvZTS6Ja4HgggJLs7MHxl9nCh8NYcO+iGG0agiaC4h9oa6Vsw2yiK+QHSZT934YoEQABNBcTNDszsrhm1m1B+bFS86PT6QFppx6oeSaeOwlMXRp1h4aK13Y2kuHhUo9ykPboPvFjeEvsrhTMt3ylHyB0r8KZyYdCrbfj4OveoHMANjuyx+76rV+/blxKMZUnLgAAAABJRU5ErkJggg=="></button>
    <button type="button" title="Previous frame" aria-label="Previous frame" onclick="animBPSIWHUYGHJWNNVL.previous_frame()"><img class="anim_icon" alt="" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAQAAAAngNWGAAAAAXNSR0IArs4c6QAAAAJiS0dEAP+Hj8y/AAAACXBIWXMAAAsTAAALEwEAmpwYAAAAB3RJTUUH3QURCAgyTCyQ6wAAANRJREFUKM9jYBjO4AiUfgzFGGAp4+yayUvX6jMwMDCsYmBgOCS4OAOrSYmMgcc8/pd5Q3irC+Neh/1AlmeBMVgZmP8yMLD8/c/cqv9r90whzv/MX7Eq/MfAwMDIwCuZdfSV8U8WDgZGRmYGrAoZGRgY/jO8b3sj/J2F6T8j4z80pzEhmIwMjAxsSbqqlkeZGP//Z8SlkJnhPwMjwx/Guoe1NhmRwk+YGH5jV8jOwMPHzcDBysAwh8FrxQwtPU99HrwBXsnAwMDAsJiBgYGBoZ1xmKYqALHhMpn1o7igAAAAAElFTkSuQmCC"></button>
    <button type="button" title="Reverse" aria-label="Reverse" onclick="animBPSIWHUYGHJWNNVL.reverse_animation()"><img class="anim_icon" alt="" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAQAAAAngNWGAAAAAXNSR0IArs4c6QAAAAJiS0dEAP+Hj8y/AAAACXBIWXMAAAsTAAALEwEAmpwYAAAAB3RJTUUH3QURCAgmVvZElgAAAVFJREFUKM+t0k8ow3EYx/H3s/2aLDUSZctFkgsHEi1XLi5ukpPSWsuJklwclsPSsDKFi7MSJ0I5qF2GHO2m0FY7+BdNv7Y9DpuxDSt5vsfvq+fT9/k+8D8VBxIAWH6H0ead4Qb5BRwCENoceZi5Stl/6BgCBmtWhjzxg4mUQ02rAhil7JgB9tze7aTLxFAKsUUd14B9ZzCyFUk401gQyQJaDNcBHwv7t7ETd0ZVQFEEzcNCdE/1wtj15imGWlEB8qkf2QaAWjbG/bPSamIDyX65/iwDIFx7tWjUvWCoSo5oGbYATN7PORt7W9IZEQXJH8ohuN7C0VVX91KNqYhq4a1lEGJI0j892tazXCWQRUpwAbYDcHczPxXuajq3mbnhfANz5eOJxsuNvs7+jud0UcuyL3QAkuEMx4rnIvBYq1JhEwPAUb3fG7x8tVdc292/7Po7f2VqA+Yz7ZwAAAAASUVORK5CYII="></button>
    <button type="button" title="Pause" aria-label="Pause" onclick="animBPSIWHUYGHJWNNVL.pause_animation()"><img class="anim_icon" alt="" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAQAAAAngNWGAAAAAXNSR0IArs4c6QAAAAJiS0dEAP+Hj8y/AAAACXBIWXMAAAsTAAALEwEAmpwYAAAAB3RJTUUH3QURCAkR91DQ2AAAAKtJREFUKM9jYCANTEVib2K4jcRbzQihGWEC00JuNjN8Z2Q0Zo3VYWA4lL005venH9+c3ZK5IfIsMIXMBtc12Bj+MMgxMDAwMPzWe2TBzPCf4SLcZCYY4/9/RgZGBiaYFf8gljFhKiQERhUOeoX/Gf8y/GX4y/APmlj+Mfxj+MfwH64Qnnq0zr9fyfLrPzP3eQYGBobvk5x4GX4xMIij23gdib0cRWYHiVmAAQDK5ircshCbHQAAAABJRU5ErkJggg=="></button>
    <button type="button" title="Play" aria-label="Play" onclick="animBPSIWHUYGHJWNNVL.play_animation()"><img class="anim_icon" alt="" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAQAAAAngNWGAAAAAXNSR0IArs4c6QAAAAJiS0dEAP+Hj8y/AAAACXBIWXMAAAsTAAALEwEAmpwYAAAAB3RJTUUH3QURCAkEmo00MwAAAS9JREFUKM+tkj1IQmEUhp9j94LQj0FD4RRBLdLQ3ftb26PRcCiQIIiIDFwKC0OhaAiam5wVDBpqCKohQojMLYzaAiUatOtpuQrKVQl64fu+4Xt4OLwc+Fs+nNM16jsPAWS6gZXggoZfXmfhog3hcZ6aTXF87Sp68OmH4/YggAo8bmfyyeh6Z1AAKPVldyO1+Iz2uILq3AriJSe3l+H7aj+cuRnrTsVDxSxay+VYbMDnCtZxxQOU9G4nlU9E1HQBxRkCQMRGRnIbpxMARkvxCIoAorYMMrq0mJ0qu4COUW3xyVDqJC4P+86P0ewDQbQqgevhlc2C8ETApXAEFLzvwa3EXG9BoIE1GQUbv1h7k4fTXxBu6cKgUbX5M3ZzNC+a7rQ936HV56SlRpcle+Mf8wvgJ16zo/4BtQAAAABJRU5ErkJggg=="></button>
    <button type="button" title="Next frame" aria-label="Next frame" onclick="animBPSIWHUYGHJWNNVL.next_frame()"><img class="anim_icon" alt="" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAQAAAAngNWGAAAAAXNSR0IArs4c6QAAAAJiS0dEAP+Hj8y/AAAACXBIWXMAAAsTAAALEwEAmpwYAAAAB3RJTUUH3QURCAkd/uac8wAAAMhJREFUKM9jYBie4DEUQ8B+fEq3+3UrMzAwMFxjYGBgYJizYubaOUxYFUaXh/6vWfRfEMIL/+//P5gZJoei4/f/7wxnY1PeNUXdE2RgYGZgYoCrY2BBVsjKwMDAwvCS4f3SG/dXxm5gYESSQ1HIwvCPgZmB8f8Pxv+Kxxb/YfiPJIdi9T8GJgaG/38ZFd4Fx0xUYsZt4h8GBgb2D2bLy7KnMTAwMEIxFoVCXIYr1IoDnkF4XAysqNIwUMDAwMDAsADKS2NkGL4AAIARMlfNIfZMAAAAAElFTkSuQmCC"></button>
    <button type="button" title="Last frame" aria-label="Last frame" onclick="animBPSIWHUYGHJWNNVL.last_frame()"><img class="anim_icon" alt="" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAQAAAAngNWGAAAAAXNSR0IArs4c6QAAAAJiS0dEAP+Hj8y/AAAACXBIWXMAAAsTAAALEwEAmpwYAAAAB3RJTUUH3QURCAknOOpFQQAAAS9JREFUKM/dkrEvQ3EQxz/33mtoQxiYpANbLU26NAabSCcSUouGBVNDjYQaOiDpIEiKjURIw2Kx04hEYmkHEpGoJpSISaXq9Wd4P03/ht5y98197/u9XA4aK4rAWw3lgWddZ3S+/G9mEovtAB8AHE4pgTQAx8PbJweRmsq6GimmNpxaNYXVzMNNCI6A2figimwCGACK786zuWgh3qcsKf/w0pM4X0m/doNVFVzVGlEQsdRj193VxEWpH0RsdRu+zi3tVMqCAsDShoiYqiSV4OouVDFEqS9Pbiyg7vV62lpQ2BJ4Gg0meg0MbNpkYG/e+540NNFyrE1a8qHk5BaAjfnrzUaHfAWImVrLIXbgnx4/9X06s35cweWsVACa3a24PVp0X+rPv1aHFnSONdiL8Qci0lzwpOM5sQAAAABJRU5ErkJggg=="></button>
    <button type="button" title="Faster" aria-label="Faster" onclick="animBPSIWHUYGHJWNNVL.faster()">+</button>
  <form action="#n" name="_anim_loop_selectBPSIWHUYGHJWNNVL" class="anim_control">
    <label><input type="radio" name="state" value="once" checked> Once</label>
    <label><input type="radio" name="state" value="loop"> Loop</label>
    <label><input type="radio" name="state" value="reflect"> Reflect</label>
  </form>
  <div id="_anim_statusBPSIWHUYGHJWNNVL" style="display:none;font-size:0.78rem;color:#6e655a;margin-top:0.35rem;" aria-live="polite"></div>
</div>
<script>
(function() {
  /* Define the Animation class with async WebP frame loading */
  function Animation(frames_url, img_id, slider_id, interval, loop_select_id, status_id) {
    this.frames_url = frames_url;
    this.img_id = img_id;
    this.slider_id = slider_id;
    this.loop_select_id = loop_select_id;
    this.status_id = status_id;
    this.interval = interval;
    this.current_frame = 0;
    this.direction = 0;
    this.timer = null;
    this.frames = [];
    this.loaded = false;
    this.load_promise = null;
    this.pending_action = null;
    this.load_frames(false);
  }
  Animation.prototype.set_status = function(message) {
    var el = this.status_id ? document.getElementById(this.status_id) : null;
    if (!el) return;
    if (message) {
      el.textContent = message;
      el.style.display = "block";
    } else {
      el.textContent = "";
      el.style.display = "none";
    }
  };
  Animation.prototype.load_frames = function(show_status) {
    var t = this;
    if (show_status && !this.loaded) {
      this.set_status("Loading animation frames...");
    }
    if (this.loaded) return Promise.resolve();
    if (this.load_promise) return this.load_promise;
    this.load_promise = fetch(this.frames_url)
      .then(function(res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function(frame_urls) {
        t.frames = new Array(frame_urls.length);
        for (var i = 0; i < frame_urls.length; i++) {
          t.frames[i] = new Image();
          t.frames[i].src = frame_urls[i];
        }
        t.loaded = true;
        var slider = document.getElementById(t.slider_id);
        if (slider) slider.max = Math.max(0, t.frames.length - 1);
        t.set_status("");
        if (t.pending_action) {
          var action = t.pending_action;
          t.pending_action = null;
          action();
        } else if (t.current_frame > 0) {
          t.set_frame(t.current_frame);
        }
      })
      .catch(function() {
        t.load_promise = null;
        if (show_status || t.pending_action) {
          t.pending_action = null;
          t.set_status("Unable to load animation frames. Click any control to retry.");
        }
      });
    return this.load_promise;
  };
  Animation.prototype.run_when_ready = function(action) {
    if (this.loaded) {
      action();
      return;
    }
    this.pending_action = action;
    this.load_frames(true);
  };
  Animation.prototype.get_loop_state = function() {
    var form = document[this.loop_select_id];
    var button_group = form && form.state;
    if (!button_group) return undefined;
    for (var i = 0; i < button_group.length; i++) {
      if (button_group[i].checked) {
        return button_group[i].value;
      }
    }
    return undefined;
  };
  Animation.prototype.set_frame = function(frame) {
    var t = this;
    var target = isNaN(frame) ? 0 : frame;
    if (!this.loaded) {
      this.current_frame = Math.max(0, target);
      var slider = document.getElementById(this.slider_id);
      if (slider) slider.value = this.current_frame;
      this.run_when_ready(function() {
        t.set_frame(Math.min(t.frames.length - 1, Math.max(0, target)));
      });
      return;
    }
    this.current_frame = Math.min(this.frames.length - 1, Math.max(0, target));
    document.getElementById(this.img_id).src = this.frames[this.current_frame].src;
    document.getElementById(this.slider_id).value = this.current_frame;
  };
  Animation.prototype.next_frame = function() {
    var t = this;
    this.run_when_ready(function() {
      t.set_frame(Math.min(t.frames.length - 1, t.current_frame + 1));
    });
  };
  Animation.prototype.previous_frame = function() {
    var t = this;
    this.run_when_ready(function() {
      t.set_frame(Math.max(0, t.current_frame - 1));
    });
  };
  Animation.prototype.first_frame = function() {
    var t = this;
    this.run_when_ready(function() {
      t.set_frame(0);
    });
  };
  Animation.prototype.last_frame = function() {
    var t = this;
    this.run_when_ready(function() {
      t.set_frame(t.frames.length - 1);
    });
  };
  Animation.prototype.slower = function() {
    this.interval /= 0.7;
    if (this.direction > 0) { this.play_animation(); }
    else if (this.direction < 0) { this.reverse_animation(); }
  };
  Animation.prototype.faster = function() {
    this.interval *= 0.7;
    if (this.direction > 0) { this.play_animation(); }
    else if (this.direction < 0) { this.reverse_animation(); }
  };
  Animation.prototype.anim_step_forward = function() {
    this.current_frame += 1;
    if (this.current_frame < this.frames.length) {
      this.set_frame(this.current_frame);
    } else {
      var loop_state = this.get_loop_state();
      if (loop_state == "loop") {
        this.first_frame();
      } else if (loop_state == "reflect") {
        this.last_frame();
        this.reverse_animation();
      } else {
        this.pause_animation();
        this.last_frame();
      }
    }
  };
  Animation.prototype.anim_step_reverse = function() {
    this.current_frame -= 1;
    if (this.current_frame >= 0) {
      this.set_frame(this.current_frame);
    } else {
      var loop_state = this.get_loop_state();
      if (loop_state == "loop") {
        this.last_frame();
      } else if (loop_state == "reflect") {
        this.first_frame();
        this.play_animation();
      } else {
        this.pause_animation();
        this.first_frame();
      }
    }
  };
  Animation.prototype.pause_animation = function() {
    this.direction = 0;
    this.pending_action = null;
    this.set_status("");
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  };
  Animation.prototype.play_animation = function() {
    var t = this;
    this.run_when_ready(function() {
      t.pause_animation();
      t.direction = 1;
      if (t.current_frame >= t.frames.length - 1 && t.get_loop_state() === "once") {
        t.first_frame();
      }
      if (!t.timer) t.timer = setInterval(function() { t.anim_step_forward(); }, t.interval);
    });
  };
  Animation.prototype.reverse_animation = function() {
    var t = this;
    this.run_when_ready(function() {
      t.pause_animation();
      t.direction = -1;
      if (t.current_frame <= 0 && t.get_loop_state() === "once") {
        t.last_frame();
      }
      if (!t.timer) t.timer = setInterval(function() { t.anim_step_reverse(); }, t.interval);
    });
  };
  window.animBPSIWHUYGHJWNNVL = new Animation(
    "/data/nmr-pulse-frames.json",
    "_anim_imgBPSIWHUYGHJWNNVL",
    "_anim_sliderBPSIWHUYGHJWNNVL",
    50,
    "_anim_loop_selectBPSIWHUYGHJWNNVL",
    "_anim_statusBPSIWHUYGHJWNNVL"
  );
})();
</script>
</div>

Note that the arrows representing frequencies within the appropriate bandwidth are all inverted by the pulse. However, the arrows that reside on the edge of the bandwidth or outside of it are not inverted at all. This demonstrates the importance of careful calibration of shaped pulses and the importance of using gradients to clean up stray magnetization whenever possible.

I also think this is a cool animation that would be fun to use for teaching!

[^fun]: And providing an excuse for me to play with animations in IPython notebooks.

*This post was written in an IPython notebook, which can be downloaded [here](/notebooks/NMRShapedPulseAnimation.ipynb), or viewed statically [here](http://nbviewer.ipython.org/url/modernscientist.github.com/notebooks/NMRShapedPulseAnimation.ipynb).*
