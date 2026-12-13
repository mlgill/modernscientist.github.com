---
title: "Easy Syntax Highlighting With Pygments"
date: 2013-10-24
slug: "easy_syntax_highlighting_with_pygments"
summary: "As a scientist who splits her time between both wet lab and computational work, I have learned the importance of saving code snippets for future reference. These snippets are handy when I…"
tags: ["python", "shell"]
notebook: "EasySyntaxHighlightingWithPygments.ipynb"
---

As a scientist who splits her time between both wet lab and computational work, I have learned the importance of saving code snippets for future reference. These snippets are handy when I later can't recall a clever Pandas [indexing trick](http://pandas.pydata.org/pandas-docs/stable/indexing.html) or when I want to share code with a colleague.

I spend most of my time writing code in text editors[^ed] that have syntax highlighting and I prefer my snippets similarly highlighted. While there are many syntax highlighting engines and websites in existence, one of the most powerful engines happens to be [Pygments](http://pygments.org/), which is python-based, as the name implies.

Pygments supports an [incredible list](http://pygments.org/languages/) of input languages, called lexers, and has numerous [formatters](http://pygments.org/docs/formatters/) for output. There are also many options available for output [colors and styles](http://pygments.org/docs/styles/). All of these aspects are customizable as well. Lastly, Pygments has few dependencies and can be installed using most Python package managers.

While Pygments does include many styles, including my favorite, [Monokai](http://www.monokai.nl/blog/2006/07/15/textmate-color-theme), it doesn't have a version of Monokai with a light background. For storing and sharing snippets, I prefer a light background to a dark one. So, I created my own Monokai Light style based on the color scheme [here](https://bitbucket.org/sjl/stevelosh/src/a30885eba5d365da12b264d4beac7596ce1b6ada/media/css/pygments-monokai-light.css?at=default). The style I created can be downloaded directly from [here](https://github.com/mlgill/macports-pygments-monokailight/blob/master/files/monokailight/monokailight.py) and placed in the style directory within Pygments, or it can be installed using either this [conda package](https://anaconda.org/mlgill/pygments-style-monokailight) or with MacPorts by cloning this [GitHub repository](https://github.com/mlgill/macports-pygments-monokailight).

Pygments can be run from within a python script or from the terminal using a helper command called `pygmentize`. Both methods are demonstrated for comparison.

## Input the Python Snippet

The code snippet to be highlighted will usually reside in a file or on the clipboard. For the purpose of a self-contained tutorial, it will be input as a string. Since this is predominantly a python blog, it is easy to guess which language is being used.

```python
python_snippet = r"""
#!/usr/bin/env python

import numpy as np

A = np.random.random((4,4))
Ainv = np.linalg.inv(A)

print 'A ', A
print 'Ainv', Ainv
print 'A*Ainv', np.dot(A,Ainv)"""
```

## Syntax Highlighting in Python

Pygments is a python module and can be used in the usual fashion to perform syntax highlighting within a python script. This requires the highlighter, lexer, and formatter to be imported. Several formatter options must also be set. First, `full=True` is required to output html with a complete header. Syntax highlighting won't work without this option. Second, the selected style is specified with `style='monokailight'`.

```python
from pygments import highlight
from pygments.lexers import PythonLexer
from pygments.formatters import HtmlFormatter

html_snippet = highlight(python_snippet, PythonLexer(),
                         HtmlFormatter(full=True, style='monokailight'))
```

The style names of the snippet conflict with those used by this blog, so a regular expression substitution is needed to modify the style names of the snippet. This subsitution should not be necessary in most other use cases.

```python
import re
html_snippet_sub = re.sub(r"""(body \.|class=")""", r"""\1pygm""",html_snippet)
```

Normally, the output would be saved to a file or sent to the clipboard. For this tutorial, it will be displayed using the `HTML` command, which is one of IPython's powerful [display options](http://nbviewer.ipython.org/urls/raw.github.com/ipython/ipython/1.x/examples/notebooks/Part%205%20-%20Rich%20Display%20System.ipynb).

```python
from IPython.core.display import HTML
HTML(html_snippet_sub)
```

<div class="nb-output nb-output-html">
<!DOCTYPE html PUBLIC "-//W3C//DTD HTML 4.01//EN"
   "http://www.w3.org/TR/html4/strict.dtd">

<html>
<head>
  <title></title>
  <meta http-equiv="content-type" content="text/html; charset=None">
  
</head>
<body>
<h2></h2>

<div class="pygmhighlight"><pre><span class="pygmc">#!/usr/bin/env python</span>

<span class="pygmkn">import</span> <span class="pygmnn">numpy</span> <span class="pygmkn">as</span> <span class="pygmnn">np</span>

<span class="pygmn">A</span> <span class="pygmo">=</span> <span class="pygmn">np</span><span class="pygmo">.</span><span class="pygmn">random</span><span class="pygmo">.</span><span class="pygmn">random</span><span class="pygmp">((</span><span class="pygmmi">4</span><span class="pygmp">,</span><span class="pygmmi">4</span><span class="pygmp">))</span>
<span class="pygmn">Ainv</span> <span class="pygmo">=</span> <span class="pygmn">np</span><span class="pygmo">.</span><span class="pygmn">linalg</span><span class="pygmo">.</span><span class="pygmn">inv</span><span class="pygmp">(</span><span class="pygmn">A</span><span class="pygmp">)</span>

<span class="pygmk">print</span> <span class="pygms">&#39;A &#39;</span><span class="pygmp">,</span> <span class="pygmn">A</span>
<span class="pygmk">print</span> <span class="pygms">&#39;Ainv&#39;</span><span class="pygmp">,</span> <span class="pygmn">Ainv</span>
<span class="pygmk">print</span> <span class="pygms">&#39;A*Ainv&#39;</span><span class="pygmp">,</span> <span class="pygmn">np</span><span class="pygmo">.</span><span class="pygmn">dot</span><span class="pygmp">(</span><span class="pygmn">A</span><span class="pygmp">,</span><span class="pygmn">Ainv</span><span class="pygmp">)</span>
</pre></div>
</body>
</html>
</div>

## Highlighting in the Terminal Using Pygmentize

The most common way I used Pygments is from the terminal via `pygmentize`, which is an accessory command to Pygments. Here is an example with options similar to those used in the python code above:

```bash
pygmentize -l python -f html -O full,style=monokailight \
           -o ./python_snippet.html ./python_snippet.py
```

This command will read the file `python_snippet.py` and output to the file whose name follows the `-o` flag, which is `python_snippet.html` in this case. If the output file is omitted, the html result is returned to the terminal as output. The language (lexer), output format, and options are set with the `-l`, `-f`, and `-O` flags, respectively. The options are `full`, which is analogous to the python `full=True` option and the style selection of monokailight. In many cases, `pygmentize` can guess lexer and output name from the input and output file extensions, so the `-l` and `-f` flags are not always necessary.

On Mac OS X, code snippets can be copied to the clipboard, sent to `pygmentize`, and then the syntax highlighted result returned to the clipboard using the `pbpaste` and `pbcopy` commands.

```bash
pbpaste | pygmentize -l python -f html -O full,style=monokailight | pbcopy
```

## Customizing Output: Adding Line Numbers

There are various options for altering the appearance of the output. Line numbers are one common option, and they can be added with `linenos=True`.

```python
html_snippet_linenos = highlight(python_snippet, PythonLexer(), 
                                 HtmlFormatter(full=True, style='monokailight', linenos=True))
```

Alternatively, line numbers can be included in `pygmentize` output by adding the option `linenos=1`.

```bash
pygmentize -l python -f html -O full,style=monokailight,linenos=1 \
-o ./python_snippet_linenos.html ./python_snippet.py
```

Here is the result with line numbers after again making the necessary modifications to avoid conflicts with styles associated with this blog.

```python
html_snippet_linenos_sub = re.sub(r"""(body \.|class=")""", 
                                  r"""\1pygm""", html_snippet_linenos)
HTML(html_snippet_linenos_sub)
```

<div class="nb-output nb-output-html">
<!DOCTYPE html PUBLIC "-//W3C//DTD HTML 4.01//EN"
   "http://www.w3.org/TR/html4/strict.dtd">

<html>
<head>
  <title></title>
  <meta http-equiv="content-type" content="text/html; charset=None">
  
</head>
<body>
<h2></h2>

<table class="pygmhighlighttable"><tr><td class="pygmlinenos"><div class="pygmlinenodiv"><pre> 1
 2
 3
 4
 5
 6
 7
 8
 9
10</pre></div></td><td class="pygmcode"><div class="pygmhighlight"><pre><span class="pygmc">#!/usr/bin/env python</span>

<span class="pygmkn">import</span> <span class="pygmnn">numpy</span> <span class="pygmkn">as</span> <span class="pygmnn">np</span>

<span class="pygmn">A</span> <span class="pygmo">=</span> <span class="pygmn">np</span><span class="pygmo">.</span><span class="pygmn">random</span><span class="pygmo">.</span><span class="pygmn">random</span><span class="pygmp">((</span><span class="pygmmi">4</span><span class="pygmp">,</span><span class="pygmmi">4</span><span class="pygmp">))</span>
<span class="pygmn">Ainv</span> <span class="pygmo">=</span> <span class="pygmn">np</span><span class="pygmo">.</span><span class="pygmn">linalg</span><span class="pygmo">.</span><span class="pygmn">inv</span><span class="pygmp">(</span><span class="pygmn">A</span><span class="pygmp">)</span>

<span class="pygmk">print</span> <span class="pygms">&#39;A &#39;</span><span class="pygmp">,</span> <span class="pygmn">A</span>
<span class="pygmk">print</span> <span class="pygms">&#39;Ainv&#39;</span><span class="pygmp">,</span> <span class="pygmn">Ainv</span>
<span class="pygmk">print</span> <span class="pygms">&#39;A*Ainv&#39;</span><span class="pygmp">,</span> <span class="pygmn">np</span><span class="pygmo">.</span><span class="pygmn">dot</span><span class="pygmp">(</span><span class="pygmn">A</span><span class="pygmp">,</span><span class="pygmn">Ainv</span><span class="pygmp">)</span>
</pre></div>
</td></tr></table></body>
</html>
</div>

That's it! Pygments makes it extremely easy to create syntax highlighted code snippets.

*This post was written in an IPython notebook, which can be downloaded [here](https://github.com/mlgill/modernscientist.github.com/blob/master/notebooks/EasySyntaxHighlightingWithPygments.ipynb), or viewed statically [here](http://nbviewer.ipython.org/url/modernscientist.github.com/notebooks/EasySyntaxHighlightingWithPygments.ipynb).* 

[^ed]: [Vim](http://www.vim.org/) and [Sublime Text](http://www.sublimetext.com/) really are the *only* editors worth using.
